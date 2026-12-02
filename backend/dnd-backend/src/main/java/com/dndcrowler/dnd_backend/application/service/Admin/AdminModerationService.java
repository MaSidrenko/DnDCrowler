package com.dndcrowler.dnd_backend.application.service.Admin;

import java.util.Objects;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dndcrowler.dnd_backend.application.model.AdminDashboard;
import com.dndcrowler.dnd_backend.application.model.PageResult;
import com.dndcrowler.dnd_backend.application.port.in.AdminModerationUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.Admin.AdminModerationCommand;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminCampaignSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminUserSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.in.query.ModerationActionSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.out.Admin.AdminCampaignRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.Admin.AdminUserRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.Admin.ModerationActionRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.Campaign.CampaignRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.application.service.exception.AdminAccessDeniedException;
import com.dndcrowler.dnd_backend.application.service.exception.AdminSelfModerationException;
import com.dndcrowler.dnd_backend.application.service.exception.CampaignNotFoundException;
import com.dndcrowler.dnd_backend.application.service.exception.ProtectedAdminAccountException;
import com.dndcrowler.dnd_backend.application.service.exception.UserNotFoundException;
import com.dndcrowler.dnd_backend.domain.model.Campaign.Campaign;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignModerationStatus;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationAction;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationActionType;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationTargetType;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

@Service
public class AdminModerationService implements AdminModerationUseCase {
	private static final Logger log =
			LoggerFactory.getLogger(AdminModerationService.class);

	private final UserRepositoryPort userRepository;
	private final AdminUserRepositoryPort adminUserRepository;
	private final CampaignRepositoryPort campaignRepository;
	private final AdminCampaignRepositoryPort adminCampaignRepository;
	private final ModerationActionRepositoryPort actionRepository;

	public AdminModerationService(
			UserRepositoryPort userRepository,
			AdminUserRepositoryPort adminUserRepository,
			CampaignRepositoryPort campaignRepository,
			AdminCampaignRepositoryPort adminCampaignRepository,
			ModerationActionRepositoryPort actionRepository) {
		this.userRepository = userRepository;
		this.adminUserRepository = adminUserRepository;
		this.campaignRepository = campaignRepository;
		this.adminCampaignRepository = adminCampaignRepository;
		this.actionRepository = actionRepository;
	}

	@Override
	@Transactional(readOnly = true)
	public PageResult<User> searchUsers(
			Long currentAdminId,
			AdminUserSearchCriteria criteria) {
		ensureAdmin(currentAdminId);
		return adminUserRepository.searchUsers(criteria);
	}

	@Override
	@Transactional(readOnly = true)
	public User getUser(Long userId, Long currentAdminId) {
		ensureAdmin(currentAdminId);
		return userRepository.findById(userId)
				.orElseThrow(() -> new UserNotFoundException(userId));
	}

	@Override
	@Transactional
	public User blockUser(
			Long userId,
			AdminModerationCommand command) {
		ensureAdmin(command.currentAdminId());
		ensureDifferentAccount(userId, command.currentAdminId());

		User target = adminUserRepository.findByIdForUpdate(userId)
				.orElseThrow(() -> new UserNotFoundException(userId));
		ensureNotAdministrator(target);

		User saved = userRepository.save(target.block(command.reason()));
		recordAction(
				command,
				ModerationTargetType.USER,
				userId,
				ModerationActionType.USER_BLOCKED);
		log.info(
				"User blocked by administrator: adminId={}, userId={}",
				command.currentAdminId(),
				userId);
		return saved;
	}

	@Override
	@Transactional
	public User unblockUser(
			Long userId,
			AdminModerationCommand command) {
		ensureAdmin(command.currentAdminId());
		ensureDifferentAccount(userId, command.currentAdminId());

		User target = adminUserRepository.findByIdForUpdate(userId)
				.orElseThrow(() -> new UserNotFoundException(userId));
		ensureNotAdministrator(target);

		User saved = userRepository.save(target.unblock());
		recordAction(
				command,
				ModerationTargetType.USER,
				userId,
				ModerationActionType.USER_UNBLOCKED);
		log.info(
				"User unblocked by administrator: adminId={}, userId={}",
				command.currentAdminId(),
				userId);
		return saved;
	}

	@Override
	@Transactional(readOnly = true)
	public PageResult<Campaign> searchCampaigns(
			Long currentAdminId,
			AdminCampaignSearchCriteria criteria) {
		ensureAdmin(currentAdminId);
		return adminCampaignRepository.searchCampaigns(criteria);
	}

	@Override
	@Transactional(readOnly = true)
	public Campaign getCampaign(Long campaignId, Long currentAdminId) {
		ensureAdmin(currentAdminId);
		return campaignRepository.findById(campaignId)
				.orElseThrow(() -> new CampaignNotFoundException(campaignId));
	}

	@Override
	@Transactional
	public Campaign hideCampaign(
			Long campaignId,
			AdminModerationCommand command) {
		ensureAdmin(command.currentAdminId());
		Campaign campaign = campaignRepository.findByIdForUpdate(campaignId)
				.orElseThrow(() -> new CampaignNotFoundException(campaignId));

		Campaign saved = campaignRepository.save(
				campaign.hide(command.reason()));
		recordAction(
				command,
				ModerationTargetType.CAMPAIGN,
				campaignId,
				ModerationActionType.CAMPAIGN_HIDDEN);
		log.info(
				"Campaign hidden by administrator: adminId={}, campaignId={}",
				command.currentAdminId(),
				campaignId);
		return saved;
	}

	@Override
	@Transactional
	public Campaign restoreCampaign(
			Long campaignId,
			AdminModerationCommand command) {
		ensureAdmin(command.currentAdminId());
		Campaign campaign = campaignRepository.findByIdForUpdate(campaignId)
				.orElseThrow(() -> new CampaignNotFoundException(campaignId));

		Campaign saved = campaignRepository.save(campaign.restore());
		recordAction(
				command,
				ModerationTargetType.CAMPAIGN,
				campaignId,
				ModerationActionType.CAMPAIGN_RESTORED);
		log.info(
				"Campaign restored by administrator: adminId={}, campaignId={}",
				command.currentAdminId(),
				campaignId);
		return saved;
	}

	@Override
	@Transactional(readOnly = true)
	public PageResult<ModerationAction> searchActions(
			Long currentAdminId,
			ModerationActionSearchCriteria criteria) {
		ensureAdmin(currentAdminId);
		return actionRepository.searchActions(criteria);
	}

	@Override
	@Transactional(readOnly = true)
	public AdminDashboard getDashboard(Long currentAdminId) {
		ensureAdmin(currentAdminId);
		return new AdminDashboard(
				adminUserRepository.countUsers(),
				adminUserRepository.countUsersByStatus(UserStatus.ACTIVE),
				adminUserRepository.countUsersByStatus(UserStatus.BLOCKED),
				adminCampaignRepository.countCampaigns(),
				adminCampaignRepository.countCampaignsByModerationStatus(
						CampaignModerationStatus.VISIBLE),
				adminCampaignRepository.countCampaignsByModerationStatus(
						CampaignModerationStatus.HIDDEN));
	}

	private User ensureAdmin(Long adminId) {
		User admin = userRepository.findById(adminId)
				.orElseThrow(() -> new AdminAccessDeniedException());
		if (admin.role() != UserRole.ADMIN
				|| admin.accountStatus() != UserStatus.ACTIVE) {
			throw new AdminAccessDeniedException();
		}
		return admin;
	}

	private void ensureDifferentAccount(Long targetId, Long adminId) {
		if (Objects.equals(targetId, adminId)) {
			throw new AdminSelfModerationException();
		}
	}

	private void ensureNotAdministrator(User target) {
		if (target.role() == UserRole.ADMIN) {
			throw new ProtectedAdminAccountException();
		}
	}

	private void recordAction(
			AdminModerationCommand command,
			ModerationTargetType targetType,
			Long targetId,
			ModerationActionType actionType) {
		actionRepository.save(ModerationAction.create(
				command.currentAdminId(),
				targetType,
				targetId,
				actionType,
				command.reason()));
	}
}
