package com.example.backend.image;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * Public pictures. The address holds a random key, so it cannot be guessed.
 * A replaced picture gets a new key, so the browser may keep each one for a long time.
 */
@RestController
@RequestMapping("/api/images")
public class ImageController {

    private final ImageStorage storage;

    public ImageController(ImageStorage storage) {
        this.storage = storage;
    }

    @GetMapping("/{folder}/{key}")
    public ResponseEntity<byte[]> get(@PathVariable String folder, @PathVariable String key) throws IOException {
        ImageKind kind = ImageKind.fromFolder(folder).orElseThrow(ImageController::notFound);
        Path file = storage.find(kind, key).orElseThrow(ImageController::notFound);

        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=31536000, immutable")
                .header("X-Content-Type-Options", "nosniff")
                .body(Files.readAllBytes(file));
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Picture not found");
    }
}
