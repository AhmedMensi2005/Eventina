package com.example.backend.user;

import com.example.backend.user.dto.AvatarResponse;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/users/me/avatar")
public class UserAvatarController {

    private final UserAvatarService avatarService;

    public UserAvatarController(UserAvatarService avatarService) {
        this.avatarService = avatarService;
    }

    // The account comes from the token, so no request carries a user ID.
    @PutMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<AvatarResponse> replace(@RequestPart("file") MultipartFile file) {
        return noStore(avatarService.replace(file));
    }

    @DeleteMapping
    public ResponseEntity<AvatarResponse> remove() {
        return noStore(avatarService.remove());
    }

    private ResponseEntity<AvatarResponse> noStore(AvatarResponse body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
