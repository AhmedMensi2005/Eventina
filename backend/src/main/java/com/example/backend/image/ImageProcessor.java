package com.example.backend.image;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * Checks an uploaded picture from its content, then re-encodes it as a small PNG.
 * Decoding and re-encoding drops EXIF/GPS data and anything hidden in the original file.
 */
@Component
public class ImageProcessor {

    public static final long MAX_BYTES = 5L * 1024 * 1024;
    public static final long MAX_PIXELS = 25_000_000L;
    public static final String LIMITS = "max 5 MB, JPEG or PNG only, up to 25 megapixels";

    private static final byte[] PNG_MAGIC = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};

    static {
        // Work in memory: no temporary files for the decoder.
        ImageIO.setUseCache(false);
    }

    public byte[] process(byte[] data, ImageKind kind) {
        if (data.length == 0) {
            throw refuse(HttpStatus.BAD_REQUEST, "The file is empty (" + LIMITS + ")");
        }
        if (data.length > MAX_BYTES) {
            throw refuse(HttpStatus.PAYLOAD_TOO_LARGE, "The file is too big (" + LIMITS + ")");
        }
        String format = formatOf(data);
        if (format == null) {
            throw refuse(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "This file type is not allowed (" + LIMITS + ")");
        }

        BufferedImage source = decode(data, format, kind);
        return encode(resize(source, kind));
    }

    // The type comes from the first bytes, never from the filename or the Content-Type header.
    private static String formatOf(byte[] data) {
        if (data.length >= 3 && (data[0] & 0xFF) == 0xFF && (data[1] & 0xFF) == 0xD8 && (data[2] & 0xFF) == 0xFF) {
            return "jpeg";
        }
        if (data.length >= PNG_MAGIC.length) {
            for (int i = 0; i < PNG_MAGIC.length; i++) {
                if (data[i] != PNG_MAGIC[i]) return null;
            }
            return "png";
        }
        return null;
    }

    private BufferedImage decode(byte[] data, String format, ImageKind kind) {
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(data))) {
            Iterator<ImageReader> readers = ImageIO.getImageReadersByFormatName(format);
            if (input == null || !readers.hasNext()) throw unreadable();

            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);

                // The size is known from the header, so a huge image is refused before it is decoded.
                if (width <= 0 || height <= 0 || (long) width * height > MAX_PIXELS) {
                    throw refuse(HttpStatus.PAYLOAD_TOO_LARGE, "The image is too large (" + LIMITS + ")");
                }

                // Reading every n-th pixel keeps memory low for big photos; the result stays
                // at least twice the target size so the final resize is still smooth.
                ImageReadParam param = reader.getDefaultReadParam();
                int step = subsampling(width, height, kind);
                if (step > 1) param.setSourceSubsampling(step, step, 0, 0);

                BufferedImage image = reader.read(0, param);
                if (image == null) throw unreadable();
                return image;
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException exception) {
            if (exception instanceof ResponseStatusException status) throw status;
            throw unreadable();
        }
    }

    static int subsampling(int width, int height, ImageKind kind) {
        int reference = kind.square() ? Math.min(width, height) : Math.max(width, height);
        return Math.max(1, reference / (2 * kind.size()));
    }

    private static BufferedImage resize(BufferedImage source, ImageKind kind) {
        int width = source.getWidth();
        int height = source.getHeight();
        int cropX = 0;
        int cropY = 0;
        int cropWidth = width;
        int cropHeight = height;
        int targetWidth;
        int targetHeight;

        if (kind.square()) {
            int side = Math.min(width, height);
            cropX = (width - side) / 2;
            cropY = (height - side) / 2;
            cropWidth = side;
            cropHeight = side;
            targetWidth = targetHeight = Math.min(side, kind.size());
        } else {
            double scale = Math.min(1.0, (double) kind.size() / Math.max(width, height));
            targetWidth = Math.max(1, (int) Math.round(width * scale));
            targetHeight = Math.max(1, (int) Math.round(height * scale));
        }

        boolean alpha = source.getColorModel().hasAlpha();
        BufferedImage target = new BufferedImage(
                targetWidth, targetHeight, alpha ? BufferedImage.TYPE_INT_ARGB : BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = target.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            graphics.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            graphics.drawImage(source,
                    0, 0, targetWidth, targetHeight,
                    cropX, cropY, cropX + cropWidth, cropY + cropHeight,
                    null);
        } finally {
            graphics.dispose();
        }
        return target;
    }

    private static byte[] encode(BufferedImage image) {
        try (ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            if (!ImageIO.write(image, "png", output)) throw unreadable();
            return output.toByteArray();
        } catch (IOException exception) {
            throw unreadable();
        }
    }

    private static ResponseStatusException unreadable() {
        return refuse(HttpStatus.BAD_REQUEST, "This image cannot be read (" + LIMITS + ")");
    }

    private static ResponseStatusException refuse(HttpStatus status, String message) {
        return new ResponseStatusException(status, message);
    }
}
