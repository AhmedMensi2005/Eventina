package com.example.backend.user;

import com.example.backend.user.dto.ProfileResponse;
import com.example.backend.user.dto.UpdateProfileRequest;
import com.example.backend.user.dto.UpdateProfileResponse;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users/me/profile")
public class UserProfileController {

    private final UserProfileService userProfileService;

    public UserProfileController(UserProfileService userProfileService) {
        this.userProfileService = userProfileService;
    }

    // The account comes from the token, so no request carries a user ID.
    @GetMapping
    public ResponseEntity<ProfileResponse> getProfile() {
        return noStore(userProfileService.getProfile());
    }

    @PutMapping
    public ResponseEntity<UpdateProfileResponse> updateProfile(@Valid @RequestBody UpdateProfileRequest request) {
        return noStore(userProfileService.updateProfile(request));
    }

    private <T> ResponseEntity<T> noStore(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }
}
