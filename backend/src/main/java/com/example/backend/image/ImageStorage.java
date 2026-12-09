package com.example.backend.image;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Pictures on disk, under random names made by the server. */
@Component
public class ImageStorage {

    private static final Logger log = LoggerFactory.getLogger(ImageStorage.class);
    private static final Pattern KEY = Pattern.compile("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$");

    private final Path root;

    public ImageStorage(@Value("${eventina.storage.dir:./uploads}") String directory) {
        this.root = Path.of(directory).toAbsolutePath().normalize();
    }

    /** Writes the picture and returns its new key. */
    public String save(ImageKind kind, byte[] png) {
        String key = UUID.randomUUID().toString();
        try {
            Path folder = root.resolve(kind.folder());
            Files.createDirectories(folder);
            Files.write(folder.resolve(key + ".png"), png, StandardOpenOption.CREATE_NEW);
            return key;
        } catch (IOException exception) {
            throw new UncheckedIOException("The picture could not be stored", exception);
        }
    }

    /** The file of a key, or empty when the key is not one we made or the file is missing. */
    public Optional<Path> find(ImageKind kind, String key) {
        if (key == null || !KEY.matcher(key).matches()) return Optional.empty();
        Path file = root.resolve(kind.folder()).resolve(key + ".png").normalize();
        if (!file.startsWith(root) || !Files.isRegularFile(file)) return Optional.empty();
        return Optional.of(file);
    }

    /** Removes a picture. A missing file is not an error. */
    public void delete(ImageKind kind, String key) {
        find(kind, key).ifPresent(file -> {
            try {
                Files.deleteIfExists(file);
            } catch (IOException exception) {
                log.warn("Could not delete the old {} picture {}", kind.folder(), key);
            }
        });
    }
}
