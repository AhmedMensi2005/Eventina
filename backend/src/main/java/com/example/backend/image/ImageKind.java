package com.example.backend.image;

import java.util.Arrays;
import java.util.Optional;

/** The two kinds of picture a person can upload, with the folder and size policy of each. */
public enum ImageKind {
    // Square, centre-cropped.
    AVATAR("avatars", 256, true),
    // Keeps its proportions; the long side is limited.
    LOGO("logos", 512, false);

    private final String folder;
    private final int size;
    private final boolean square;

    ImageKind(String folder, int size, boolean square) {
        this.folder = folder;
        this.size = size;
        this.square = square;
    }

    public String folder() {
        return folder;
    }

    public int size() {
        return size;
    }

    public boolean square() {
        return square;
    }

    /** Public path of the stored picture, or null when there is none. */
    public String urlOf(String key) {
        return key == null ? null : "/api/images/" + folder + "/" + key;
    }

    public static Optional<ImageKind> fromFolder(String folder) {
        return Arrays.stream(values()).filter(kind -> kind.folder.equals(folder)).findFirst();
    }
}
