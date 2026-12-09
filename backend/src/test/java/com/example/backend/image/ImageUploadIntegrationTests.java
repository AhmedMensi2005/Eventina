package com.example.backend.image;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.example.backend.company.Company;
import com.example.backend.company.CompanyRepository;
import com.example.backend.user.*;
import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:image-upload;MODE=PostgreSQL;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
@Transactional
class ImageUploadIntegrationTests {
    private static final String AVATAR = "/api/users/me/avatar";
    private static final String LOGO = "/api/company/profile/logo";
    private static final Path STORAGE = createStorage();

    @DynamicPropertySource
    static void storage(DynamicPropertyRegistry registry) {
        registry.add("eventina.storage.dir", STORAGE::toString);
    }

    @Autowired MockMvc mvc;
    @Autowired CompanyRepository companies;
    @Autowired UserRepository users;
    @Autowired EntityManager entityManager;

    private Company company;

    @BeforeEach
    void setUp() {
        company = new Company();
        company.setName("Our company");
        company.setEmail("contact@ours.test");
        companies.saveAndFlush(company);

        Admin admin = new Admin();
        admin.setCompany(company);
        user(admin, "admin");
        Manager manager = new Manager();
        manager.setCompany(company);
        user(manager, "manager");
        user(new Participant(), "participant");
        user(new Participant(), "other");
    }

    @AfterAll
    static void cleanUp() throws IOException {
        try (var files = Files.walk(STORAGE)) {
            files.sorted(java.util.Comparator.reverseOrder()).forEach(path -> path.toFile().delete());
        }
    }

    // ---- profile picture ----

    @Test
    void participantUploadsAJpegAndItIsServedAsAResizedPng() throws Exception {
        String url = upload(AVATAR, "participant", "PARTICIPANT", "me.jpg", "image/jpeg", image("jpeg", 1200, 800))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String path = JsonPath.read(url, "$.avatarUrl");
        assertThat(path).startsWith("/api/images/avatars/");

        byte[] served = mvc.perform(get(path))
                .andExpect(status().isOk())
                .andExpect(content().contentType("image/png"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Cache-Control", "public, max-age=31536000, immutable"))
                .andReturn().getResponse().getContentAsByteArray();
        BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(served));
        assertThat(decoded.getWidth()).isEqualTo(256);
        assertThat(decoded.getHeight()).isEqualTo(256);
    }

    @Test
    void aPngIsAccepted() throws Exception {
        upload(AVATAR, "participant", "PARTICIPANT", "me.png", "image/png", image("png", 300, 300))
                .andExpect(status().isOk());
    }

    @Test
    void servedPictureNeedsNoToken() throws Exception {
        String path = JsonPath.read(upload(AVATAR, "participant", "PARTICIPANT", "a.png", "image/png",
                image("png", 64, 64)).andReturn().getResponse().getContentAsString(), "$.avatarUrl");
        mvc.perform(get(path)).andExpect(status().isOk());
    }

    @Test
    void metadataIsStrippedFromTheStoredFile() throws Exception {
        byte[] withText = image("png", 64, 64);
        // A PNG text chunk stands in for hidden data: insert a valid one after the header chunk.
        byte[] data = ("Comment" + '\0' + "SECRET-PAYLOAD").getBytes(StandardCharsets.ISO_8859_1);
        byte[] type = "tEXt".getBytes(StandardCharsets.US_ASCII);
        java.util.zip.CRC32 crc = new java.util.zip.CRC32();
        crc.update(type);
        crc.update(data);
        ByteArrayOutputStream tagged = new ByteArrayOutputStream();
        tagged.write(withText, 0, 33);
        tagged.write(java.nio.ByteBuffer.allocate(4).putInt(data.length).array());
        tagged.write(type);
        tagged.write(data);
        tagged.write(java.nio.ByteBuffer.allocate(4).putInt((int) crc.getValue()).array());
        tagged.write(withText, 33, withText.length - 33);

        String path = JsonPath.read(upload(AVATAR, "participant", "PARTICIPANT", "a.png", "image/png",
                tagged.toByteArray()).andExpect(status().isOk()).andReturn().getResponse().getContentAsString(),
                "$.avatarUrl");
        byte[] served = mvc.perform(get(path)).andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(served, StandardCharsets.ISO_8859_1)).doesNotContain("SECRET-PAYLOAD");
    }

    @Test
    void svgIsRefusedEvenWithAnImageNameAndContentType() throws Exception {
        byte[] svg = "<svg xmlns=\"http://www.w3.org/2000/svg\"><script>alert(1)</script></svg>"
                .getBytes(StandardCharsets.UTF_8);
        upload(AVATAR, "participant", "PARTICIPANT", "me.png", "image/png", svg)
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("JPEG or PNG only")));
        assertThat(stored("participant").getAvatarKey()).isNull();
    }

    @Test
    void gifAndWebpAreRefused() throws Exception {
        byte[] gif = image("gif", 20, 20);
        upload(AVATAR, "participant", "PARTICIPANT", "me.jpg", "image/jpeg", gif)
                .andExpect(status().isUnsupportedMediaType());

        byte[] webp = new byte[64];
        System.arraycopy("RIFF".getBytes(StandardCharsets.US_ASCII), 0, webp, 0, 4);
        System.arraycopy("WEBPVP8 ".getBytes(StandardCharsets.US_ASCII), 0, webp, 8, 8);
        upload(AVATAR, "participant", "PARTICIPANT", "me.webp", "image/webp", webp)
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void aTextFileDisguisedAsAPngIsRefused() throws Exception {
        upload(AVATAR, "participant", "PARTICIPANT", "photo.png", "image/png", "hello".getBytes(StandardCharsets.UTF_8))
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void aFileWithPngMagicBytesButNoImageIsRefused() throws Exception {
        byte[] fake = new byte[200];
        System.arraycopy(new byte[] {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A}, 0, fake, 0, 8);
        upload(AVATAR, "participant", "PARTICIPANT", "photo.png", "image/png", fake)
                .andExpect(status().isBadRequest());
        assertThat(stored("participant").getAvatarKey()).isNull();
    }

    @Test
    void aFileOverFiveMegabytesIsRefused() throws Exception {
        byte[] big = new byte[5 * 1024 * 1024 + 1];
        big[0] = (byte) 0xFF;
        big[1] = (byte) 0xD8;
        big[2] = (byte) 0xFF;
        upload(AVATAR, "participant", "PARTICIPANT", "big.jpg", "image/jpeg", big)
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("max 5 MB")));
    }

    @Test
    void anImageOverTwentyFiveMegapixelsIsRefusedBeforeItIsDecoded() throws Exception {
        // 6000 x 4500 = 27 MP of one colour: a small PNG that would be huge in memory.
        upload(AVATAR, "participant", "PARTICIPANT", "wide.png", "image/png", image("png", 6000, 4500))
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("25 megapixels")));
    }

    @Test
    void aTwelveMegapixelPhotoIsAccepted() throws Exception {
        upload(AVATAR, "participant", "PARTICIPANT", "phone.jpg", "image/jpeg", image("jpeg", 4000, 3000))
                .andExpect(status().isOk());
    }

    @Test
    void replacingDeletesTheOldFile() throws Exception {
        String first = keyOf(upload(AVATAR, "participant", "PARTICIPANT", "a.png", "image/png", image("png", 64, 64)));
        assertThat(fileOf("avatars", first)).exists();

        String second = keyOf(upload(AVATAR, "participant", "PARTICIPANT", "b.png", "image/png", image("png", 64, 64)));
        assertThat(second).isNotEqualTo(first);
        assertThat(fileOf("avatars", first)).doesNotExist();
        assertThat(fileOf("avatars", second)).exists();
        assertThat(stored("participant").getAvatarKey()).isEqualTo(second);
    }

    @Test
    void removingClearsTheKeyAndDeletesTheFile() throws Exception {
        String key = keyOf(upload(AVATAR, "participant", "PARTICIPANT", "a.png", "image/png", image("png", 64, 64)));

        mvc.perform(delete(AVATAR).with(as("participant", "PARTICIPANT")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.avatarUrl").value(org.hamcrest.Matchers.nullValue()));
        assertThat(fileOf("avatars", key)).doesNotExist();
        assertThat(stored("participant").getAvatarKey()).isNull();
    }

    @Test
    void aUserOnlyChangesTheirOwnAvatarAndTheAccountComesFromTheToken() throws Exception {
        upload(AVATAR, "participant", "PARTICIPANT", "a.png", "image/png", image("png", 64, 64)).andExpect(status().isOk());

        // A user id in the request is ignored: the other account stays untouched.
        mvc.perform(multipart(HttpMethod.PUT, AVATAR + "?userId=" + stored("other").getId())
                        .file(new MockMultipartFile("file", "a.png", "image/png", image("png", 64, 64)))
                        .param("userId", String.valueOf(stored("other").getId()))
                        .with(as("manager", "MANAGER")))
                .andExpect(status().isOk());

        assertThat(stored("other").getAvatarKey()).isNull();
        assertThat(stored("manager").getAvatarKey()).isNotNull();
        assertThat(stored("participant").getAvatarKey()).isNotNull();
    }

    @Test
    void anonymousCannotUpload() throws Exception {
        mvc.perform(multipart(HttpMethod.PUT, AVATAR)
                        .file(new MockMultipartFile("file", "a.png", "image/png", image("png", 64, 64))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void avatarUrlAppearsInTheProfileAndTheCurrentAccount() throws Exception {
        String path = JsonPath.read(upload(AVATAR, "manager", "MANAGER", "a.png", "image/png", image("png", 64, 64))
                .andReturn().getResponse().getContentAsString(), "$.avatarUrl");
        entityManager.flush();
        entityManager.clear();

        mvc.perform(get("/api/users/me/profile").with(as("manager", "MANAGER")))
                .andExpect(jsonPath("$.avatarUrl").value(path));
        mvc.perform(get("/api/auth/me").with(as("manager", "MANAGER")))
                .andExpect(jsonPath("$.avatarUrl").value(path));
    }

    // ---- company logo ----

    @Test
    void adminUploadsTheLogoAndItShowsInTheProfileAndThePublicDirectory() throws Exception {
        String logoUrl = JsonPath.read(upload(LOGO, "admin", "ADMIN", "logo.png", "image/png", image("png", 900, 300))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(), "$.logoUrl");
        assertThat(logoUrl).startsWith("/api/images/logos/");

        byte[] served = mvc.perform(get(logoUrl)).andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        BufferedImage decoded = ImageIO.read(new ByteArrayInputStream(served));
        assertThat(decoded.getWidth()).isEqualTo(512);
        assertThat(decoded.getHeight()).isEqualTo(171);

        mvc.perform(get("/api/companies/available/" + company.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.logoUrl").value(logoUrl));
    }

    @Test
    void onlyTheCompanyAdminChangesTheLogo() throws Exception {
        upload(LOGO, "manager", "MANAGER", "logo.png", "image/png", image("png", 64, 64))
                .andExpect(status().isForbidden());
        upload(LOGO, "participant", "PARTICIPANT", "logo.png", "image/png", image("png", 64, 64))
                .andExpect(status().isForbidden());
        mvc.perform(delete(LOGO).with(as("manager", "MANAGER"))).andExpect(status().isForbidden());

        entityManager.clear();
        assertThat(companies.findById(company.getId()).orElseThrow().getLogoKey()).isNull();
    }

    @Test
    void replacingAndRemovingTheLogoDeletesFilesAndClearsTheOlderAddress() throws Exception {
        company.setLogoUrl("https://cdn.example.test/old.png");
        companies.saveAndFlush(company);
        // The older address keeps showing until a logo is uploaded.
        mvc.perform(get("/api/companies/available/" + company.getId()))
                .andExpect(jsonPath("$.logoUrl").value("https://cdn.example.test/old.png"));

        String first = logoKeyOf(upload(LOGO, "admin", "ADMIN", "a.png", "image/png", image("png", 64, 64)));
        String second = logoKeyOf(upload(LOGO, "admin", "ADMIN", "b.png", "image/png", image("png", 64, 64)));
        assertThat(fileOf("logos", first)).doesNotExist();
        assertThat(fileOf("logos", second)).exists();

        mvc.perform(delete(LOGO).with(as("admin", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.logoUrl").value(org.hamcrest.Matchers.nullValue()));
        assertThat(fileOf("logos", second)).doesNotExist();
        entityManager.clear();
        Company reloaded = companies.findById(company.getId()).orElseThrow();
        assertThat(reloaded.getLogoKey()).isNull();
        assertThat(reloaded.getLogoUrl()).isNull();
    }

    @Test
    void logoFileIsRefusedWhenItIsNotAnImage() throws Exception {
        upload(LOGO, "admin", "ADMIN", "logo.png", "image/png", "<svg/>".getBytes(StandardCharsets.UTF_8))
                .andExpect(status().isUnsupportedMediaType());
    }

    // ---- serving ----

    @Test
    void unknownOrMalformedKeysAreNotFound() throws Exception {
        mvc.perform(get("/api/images/avatars/00000000-0000-0000-0000-000000000000")).andExpect(status().isNotFound());
        mvc.perform(get("/api/images/avatars/..%2F..%2Fapplication.properties")).andExpect(status().is4xxClientError());
        mvc.perform(get("/api/images/avatars/not-a-key")).andExpect(status().isNotFound());
        mvc.perform(get("/api/images/other/00000000-0000-0000-0000-000000000000")).andExpect(status().isNotFound());
    }

    // ---- helpers ----

    private ResultActions upload(String url, String name, String role, String filename, String type, byte[] data)
            throws Exception {
        entityManager.flush();
        entityManager.clear();
        return mvc.perform(multipart(HttpMethod.PUT, url)
                .file(new MockMultipartFile("file", filename, type, data))
                .with(as(name, role)));
    }

    private String keyOf(ResultActions result) throws Exception {
        String path = JsonPath.read(result.andExpect(status().isOk()).andReturn().getResponse().getContentAsString(),
                "$.avatarUrl");
        return path.substring(path.lastIndexOf('/') + 1);
    }

    private String logoKeyOf(ResultActions result) throws Exception {
        String path = JsonPath.read(result.andExpect(status().isOk()).andReturn().getResponse().getContentAsString(),
                "$.logoUrl");
        return path.substring(path.lastIndexOf('/') + 1);
    }

    private Path fileOf(String folder, String key) {
        return STORAGE.resolve(folder).resolve(key + ".png");
    }

    private User stored(String name) {
        entityManager.flush();
        entityManager.clear();
        return users.findByEmailIgnoreCase(name + "@example.test").orElseThrow();
    }

    private static byte[] image(String format, int width, int height) throws IOException {
        BufferedImage image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        for (int x = 0; x < width; x += 7) {
            for (int y = 0; y < height; y += 7) image.setRGB(x, y, 0x3366CC);
        }
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, format, output);
        return output.toByteArray();
    }

    private static RequestPostProcessor as(String name, String role) {
        return jwt().jwt(token -> token.subject(name + "@example.test"))
                .authorities(new SimpleGrantedAuthority("ROLE_" + role));
    }

    private void user(User user, String name) {
        user.setFirstName(name);
        user.setLastName(name);
        user.setEmail(name + "@example.test");
        user.setPassword("unused-test-password");
        user.setActive(true);
        users.saveAndFlush(user);
    }

    private static Path createStorage() {
        try {
            return Files.createTempDirectory("eventina-images-test");
        } catch (IOException exception) {
            throw new IllegalStateException(exception);
        }
    }
}
