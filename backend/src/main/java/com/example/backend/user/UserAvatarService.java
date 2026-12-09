package com.example.backend.user;

import com.example.backend.image.ImageKind;
import com.example.backend.image.ImageService;
import com.example.backend.user.dto.AvatarResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/** The profile picture of the signed-in account, whatever its role. */
@Service
public class UserAvatarService {

    private final UserRepository userRepository;
    private final ImageService images;

    public UserAvatarService(UserRepository userRepository, ImageService images) {
        this.userRepository = userRepository;
        this.images = images;
    }

    @Transactional
    public AvatarResponse replace(MultipartFile file) {
        User user = signedInAccount();
        String oldKey = user.getAvatarKey();
        String newKey = images.store(file, ImageKind.AVATAR);

        user.setAvatarKey(newKey);
        try {
            userRepository.saveAndFlush(user);
        } catch (RuntimeException exception) {
            images.delete(ImageKind.AVATAR, newKey);
            throw exception;
        }
        images.delete(ImageKind.AVATAR, oldKey);
        return new AvatarResponse(ImageKind.AVATAR.urlOf(newKey));
    }

    @Transactional
    public AvatarResponse remove() {
        User user = signedInAccount();
        String oldKey = user.getAvatarKey();

        user.setAvatarKey(null);
        userRepository.saveAndFlush(user);
        images.delete(ImageKind.AVATAR, oldKey);
        return new AvatarResponse(null);
    }

    // The account comes from the token, never from the request.
    private User signedInAccount() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User user = authentication == null ? null
                : userRepository.findByEmailIgnoreCase(authentication.getName()).orElse(null);
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sign in again");
        }
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Your account is inactive");
        }
        return user;
    }
}
