package com.example.backend.image;

import java.io.IOException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/** Validates an uploaded file and stores the cleaned picture. */
@Service
public class ImageService {

    private final ImageProcessor processor;
    private final ImageStorage storage;

    public ImageService(ImageProcessor processor, ImageStorage storage) {
        this.processor = processor;
        this.storage = storage;
    }

    /** Returns the key of the new picture. */
    public String store(MultipartFile file, ImageKind kind) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Choose a picture (" + ImageProcessor.LIMITS + ")");
        }
        if (file.getSize() > ImageProcessor.MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE,
                    "The file is too big (" + ImageProcessor.LIMITS + ")");
        }
        try {
            return storage.save(kind, processor.process(file.getBytes(), kind));
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "The file could not be read (" + ImageProcessor.LIMITS + ")");
        }
    }

    public void delete(ImageKind kind, String key) {
        storage.delete(kind, key);
    }
}
