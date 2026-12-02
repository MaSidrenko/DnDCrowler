package com.dndcrowler.dnd_backend.adapter.in.web.admin;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.dndcrowler.dnd_backend.adapter.in.web.admin.dto.AdminCampaignResponse;
import com.dndcrowler.dnd_backend.adapter.in.web.admin.dto.AdminDashboardResponse;
import com.dndcrowler.dnd_backend.adapter.in.web.admin.dto.AdminUserResponse;
import com.dndcrowler.dnd_backend.adapter.in.web.admin.dto.ModerationActionResponse;
import com.dndcrowler.dnd_backend.adapter.in.web.admin.dto.ModerationReasonRequest;
import com.dndcrowler.dnd_backend.adapter.in.web.admin.dto.PageResponse;
import com.dndcrowler.dnd_backend.adapter.in.web.security.AuthenticatedUserPrincipal;
import com.dndcrowler.dnd_backend.application.port.in.AdminModerationUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.Admin.AdminModerationCommand;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminCampaignSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminUserSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.in.query.ModerationActionSearchCriteria;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignModerationStatus;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignStatus;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationActionType;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationTargetType;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@RestController
@RequestMapping("/api/admin")
public class AdminModerationController {
	private final AdminModerationUseCase useCase;

	public AdminModerationController(AdminModerationUseCase useCase) {
		this.useCase = useCase;
	}

	@GetMapping("/dashboard")
	public AdminDashboardResponse dashboard(
			@AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
		return AdminDashboardResponse.from(
				useCase.getDashboard(principal.userId()));
	}

	@GetMapping("/users")
	public PageResponse<AdminUserResponse> users(
			@RequestParam(required = false) String query,
			@RequestParam(required = false) UserStatus status,
			@RequestParam(required = false) UserRole role,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
			@AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
		return PageResponse.from(
				useCase.searchUsers(
						principal.userId(),
						new AdminUserSearchCriteria(
								query, status, role, page, size)),
				AdminUserResponse::from);
	}

	@GetMapping("/users/{userId}")
	public AdminUserResponse user(
			@PathVariable Long userId,
			@AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
		return AdminUserResponse.from(
				useCase.getUser(userId, principal.userId()));
	}

	@Operation(parameters = @Parameter(
			name = "X-CSRF-TOKEN",
			in = ParameterIn.HEADER,
			required = true,
			description = "Token from GET /api/auth/csrf"))
	@PostMapping("/users/{userId}/block")
	public AdminUserResponse blockUser(
			@PathVariable Long userId,
			@Valid @RequestBody ModerationReasonRequest request,
			@AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
		return AdminUserResponse.from(useCase.blockUser(
				userId,
				new AdminModerationCommand(
						principal.userId(), request.reason())));
	}

	@Operation(parameters = @Parameter(
			name = "X-CSRF-TOKEN",
			in = ParameterIn.HEADER,
			required = true,
			description = "Token from GET /api/auth/csrf"))
	@PostMapping("/users/{userId}/unblock")
	public AdminUserResponse unblockUser(
			@PathVariable Long userId,
			@Valid @RequestBody ModerationReasonRequest request,
			@AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
		return AdminUserResponse.from(useCase.unblockUser(
				userId,
				new AdminModerationCommand(
						principal.userId(), request.reason())));
	}

	@GetMapping("/campaigns")
	public PageResponse<AdminCampaignResponse> campaigns(
			@RequestParam(required = false) String query,
			@RequestParam(required = false) CampaignModerationStatus moderationStatus,
			@RequestParam(required = false) CampaignStatus campaignStatus,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
			@AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
		return PageResponse.from(
				useCase.searchCampaigns(
						principal.userId(),
						new AdminCampaignSearchCriteria(
								query,
								moderationStatus,
								campaignStatus,
								page,
								size)),
				AdminCampaignResponse::from);
	}

	@GetMapping("/campaigns/{campaignId}")
	public AdminCampaignResponse campaign(
			@PathVariable Long campaignId,
			@AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
		return AdminCampaignResponse.from(
				useCase.getCampaign(campaignId, principal.userId()));
	}

	@Operation(parameters = @Parameter(
			name = "X-CSRF-TOKEN",
			in = ParameterIn.HEADER,
			required = true,
			description = "Token from GET /api/auth/csrf"))
	@PostMapping("/campaigns/{campaignId}/hide")
	public AdminCampaignResponse hideCampaign(
			@PathVariable Long campaignId,
			@Valid @RequestBody ModerationReasonRequest request,
			@AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
		return AdminCampaignResponse.from(useCase.hideCampaign(
				campaignId,
				new AdminModerationCommand(
						principal.userId(), request.reason())));
	}

	@Operation(parameters = @Parameter(
			name = "X-CSRF-TOKEN",
			in = ParameterIn.HEADER,
			required = true,
			description = "Token from GET /api/auth/csrf"))
	@PostMapping("/campaigns/{campaignId}/restore")
	public AdminCampaignResponse restoreCampaign(
			@PathVariable Long campaignId,
			@Valid @RequestBody ModerationReasonRequest request,
			@AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
		return AdminCampaignResponse.from(useCase.restoreCampaign(
				campaignId,
				new AdminModerationCommand(
						principal.userId(), request.reason())));
	}

	@GetMapping("/moderation-actions")
	public PageResponse<ModerationActionResponse> moderationActions(
			@RequestParam(required = false) Long adminId,
			@RequestParam(required = false) ModerationTargetType targetType,
			@RequestParam(required = false) ModerationActionType actionType,
			@RequestParam(required = false) Long targetId,
			@RequestParam(defaultValue = "0") @Min(0) int page,
			@RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
			@AuthenticationPrincipal AuthenticatedUserPrincipal principal) {
		return PageResponse.from(
				useCase.searchActions(
						principal.userId(),
						new ModerationActionSearchCriteria(
								adminId,
								targetType,
								actionType,
								targetId,
								page,
								size)),
				ModerationActionResponse::from);
	}
}
