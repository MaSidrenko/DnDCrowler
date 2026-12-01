package com.dndcrowler.dnd_backend.adapter.in.web.profile;

import java.io.IOException;

import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.dndcrowler.dnd_backend.adapter.in.web.profile.DTO.Request.UpdateProfileRequest;
import com.dndcrowler.dnd_backend.adapter.in.web.profile.DTO.Response.UserProfileResponse;
import com.dndcrowler.dnd_backend.adapter.in.web.security.AuthenticatedUserPrincipal;
import com.dndcrowler.dnd_backend.application.model.AvatarContent;
import com.dndcrowler.dnd_backend.application.port.in.UserAvatarUseCase;
import com.dndcrowler.dnd_backend.application.port.in.UserProfileUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.User.UpdateAvatarCommand;
import com.dndcrowler.dnd_backend.application.port.in.command.User.UpdateProfileCommand;
import com.dndcrowler.dnd_backend.application.service.exception.AvatarStorageException;
import com.dndcrowler.dnd_backend.domain.model.User.User;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users/me")
public class UserProfileController {
	private final UserProfileUseCase profileUseCase;
	private final UserAvatarUseCase avatarUseCase;
	private final SecurityContextRepository securityContextRepository;

	public UserProfileController(
			UserProfileUseCase profileUseCase,
			UserAvatarUseCase avatarUseCase,
			SecurityContextRepository securityContextRepository) {
		this.profileUseCase = profileUseCase;
		this.avatarUseCase = avatarUseCase;
		this.securityContextRepository = securityContextRepository;
	}

	@GetMapping
	public UserProfileResponse getMyProfile(
			@AuthenticationPrincipal
			AuthenticatedUserPrincipal principal) {
		return UserProfileResponse.from(
				profileUseCase.getMyProfile(principal.userId()));
	}

	@Operation(parameters = @Parameter(
			name = "X-CSRF-TOKEN",
			in = ParameterIn.HEADER,
			required = true,
			description = "Token from GET /api/auth/csrf"))
	@PutMapping
	public UserProfileResponse updateMyProfile(
			@Valid @RequestBody UpdateProfileRequest request,
			@AuthenticationPrincipal
			AuthenticatedUserPrincipal principal,
			Authentication authentication,
			HttpServletRequest httpRequest,
			HttpServletResponse httpResponse) {
		User updatedUser = profileUseCase.updateMyProfile(
				new UpdateProfileCommand(
						principal.userId(),
						request.username()));

		refreshSessionPrincipal(
				updatedUser,
				authentication,
				httpRequest,
				httpResponse);

		return UserProfileResponse.from(updatedUser);
	}

	@GetMapping("/avatar")
	public ResponseEntity<byte[]> getMyAvatar(
			@AuthenticationPrincipal
			AuthenticatedUserPrincipal principal) {
		AvatarContent avatar = avatarUseCase.getAvatar(
				principal.userId());

		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType(
						avatar.contentType()))
				.cacheControl(CacheControl.noStore())
				.body(avatar.content());
	}

	@Operation(parameters = @Parameter(
			name = "X-CSRF-TOKEN",
			in = ParameterIn.HEADER,
			required = true,
			description = "Token from GET /api/auth/csrf"))
	@PutMapping(
			value = "/avatar",
			consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	public UserProfileResponse updateMyAvatar(
			@RequestPart("file") MultipartFile file,
			@AuthenticationPrincipal
			AuthenticatedUserPrincipal principal) {
		try {
			User updatedUser = avatarUseCase.updateAvatar(
					new UpdateAvatarCommand(
							principal.userId(),
							file.getBytes(),
							file.getContentType()));

			return UserProfileResponse.from(updatedUser);
		} catch (IOException exception) {
			throw new AvatarStorageException(
					"Failed to read uploaded avatar",
					exception);
		}
	}

	@Operation(parameters = @Parameter(
			name = "X-CSRF-TOKEN",
			in = ParameterIn.HEADER,
			required = true,
			description = "Token from GET /api/auth/csrf"))
	@DeleteMapping("/avatar")
	public ResponseEntity<Void> deleteMyAvatar(
			@AuthenticationPrincipal
			AuthenticatedUserPrincipal principal) {
		avatarUseCase.deleteAvatar(principal.userId());
		return ResponseEntity.noContent().build();
	}

	private void refreshSessionPrincipal(
			User user,
			Authentication currentAuthentication,
			HttpServletRequest request,
			HttpServletResponse response) {
		AuthenticatedUserPrincipal updatedPrincipal =
				AuthenticatedUserPrincipal.from(user);
		UsernamePasswordAuthenticationToken updatedAuthentication =
				UsernamePasswordAuthenticationToken.authenticated(
						updatedPrincipal,
						null,
						currentAuthentication.getAuthorities());
		updatedAuthentication.setDetails(
				currentAuthentication.getDetails());

		SecurityContext context =
				SecurityContextHolder.createEmptyContext();
		context.setAuthentication(updatedAuthentication);
		SecurityContextHolder.setContext(context);
		securityContextRepository.saveContext(
				context,
				request,
				response);
	}
}
