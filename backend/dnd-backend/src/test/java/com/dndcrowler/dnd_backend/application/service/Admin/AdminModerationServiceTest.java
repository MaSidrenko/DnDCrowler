package com.dndcrowler.dnd_backend.application.service.Admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.dndcrowler.dnd_backend.application.model.AdminDashboard;
import com.dndcrowler.dnd_backend.application.model.PageResult;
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
import com.dndcrowler.dnd_backend.application.service.exception.ProtectedAdminAccountException;
import com.dndcrowler.dnd_backend.domain.model.Campaign.Campaign;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignFormat;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignModerationStatus;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignSchedule;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignStatus;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationAction;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationActionType;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationTargetType;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

@ExtendWith(MockitoExtension.class)
class AdminModerationServiceTest {
	private static final Long ADMIN_ID = 1L;
	private static final Long USER_ID = 2L;
	private static final Long CAMPAIGN_ID = 3L;
	private static final Instant NOW = Instant.parse("2026-01-01T00:00:00Z");

	@Mock
	UserRepositoryPort userRepository;
	@Mock
	AdminUserRepositoryPort adminUserRepository;
	@Mock
	CampaignRepositoryPort campaignRepository;
	@Mock
	AdminCampaignRepositoryPort adminCampaignRepository;
	@Mock
	ModerationActionRepositoryPort actionRepository;
	@InjectMocks
	AdminModerationService service;

	@Test
	void blocksUserAndRecordsAuditAction() {
		allowActiveAdmin();
		when(adminUserRepository.findByIdForUpdate(USER_ID))
				.thenReturn(Optional.of(user(USER_ID, UserRole.USER, UserStatus.ACTIVE)));
		when(userRepository.save(any(User.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		User result = service.blockUser(
				USER_ID,
				new AdminModerationCommand(ADMIN_ID, "Spam"));

		assertEquals(UserStatus.BLOCKED, result.accountStatus());
		assertEquals("Spam", result.moderationReason());
		ArgumentCaptor<ModerationAction> action =
				ArgumentCaptor.forClass(ModerationAction.class);
		verify(actionRepository).save(action.capture());
		assertEquals(ADMIN_ID, action.getValue().adminId());
		assertEquals(USER_ID, action.getValue().targetId());
		assertEquals(ModerationTargetType.USER, action.getValue().targetType());
		assertEquals(ModerationActionType.USER_BLOCKED, action.getValue().actionType());
	}

	@Test
	void unblocksUserAndRecordsAuditAction() {
		allowActiveAdmin();
		when(adminUserRepository.findByIdForUpdate(USER_ID))
				.thenReturn(Optional.of(user(USER_ID, UserRole.USER, UserStatus.BLOCKED)));
		when(userRepository.save(any(User.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		User result = service.unblockUser(
				USER_ID,
				new AdminModerationCommand(ADMIN_ID, "Appeal accepted"));

		assertEquals(UserStatus.ACTIVE, result.accountStatus());
		ArgumentCaptor<ModerationAction> action =
				ArgumentCaptor.forClass(ModerationAction.class);
		verify(actionRepository).save(action.capture());
		assertEquals(ModerationActionType.USER_UNBLOCKED, action.getValue().actionType());
	}

	@Test
	void rejectsSelfModeration() {
		allowActiveAdmin();

		assertThrows(
				AdminSelfModerationException.class,
				() -> service.blockUser(
						ADMIN_ID,
						new AdminModerationCommand(ADMIN_ID, "reason")));

		verifyNoInteractions(adminUserRepository, actionRepository);
	}

	@Test
	void protectsOtherAdministratorAccounts() {
		allowActiveAdmin();
		when(adminUserRepository.findByIdForUpdate(USER_ID))
				.thenReturn(Optional.of(user(USER_ID, UserRole.ADMIN, UserStatus.ACTIVE)));

		assertThrows(
				ProtectedAdminAccountException.class,
				() -> service.blockUser(
						USER_ID,
						new AdminModerationCommand(ADMIN_ID, "reason")));

		verify(userRepository, never()).save(any());
		verifyNoInteractions(actionRepository);
	}

	@Test
	void rejectsOrdinaryUserFromAdministration() {
		when(userRepository.findById(ADMIN_ID))
				.thenReturn(Optional.of(user(ADMIN_ID, UserRole.USER, UserStatus.ACTIVE)));

		assertThrows(
				AdminAccessDeniedException.class,
				() -> service.searchUsers(
						ADMIN_ID,
						new AdminUserSearchCriteria(null, null, null, 0, 20)));

		verifyNoInteractions(adminUserRepository);
	}

	@Test
	void rejectsBlockedAdministrator() {
		when(userRepository.findById(ADMIN_ID))
				.thenReturn(Optional.of(user(ADMIN_ID, UserRole.ADMIN, UserStatus.BLOCKED)));

		assertThrows(
				AdminAccessDeniedException.class,
				() -> service.getDashboard(ADMIN_ID));

		verifyNoInteractions(adminCampaignRepository, adminUserRepository);
	}

	@Test
	void hidesCampaignAndRecordsAuditAction() {
		allowActiveAdmin();
		when(campaignRepository.findByIdForUpdate(CAMPAIGN_ID))
				.thenReturn(Optional.of(campaign(CampaignModerationStatus.VISIBLE)));
		when(campaignRepository.save(any(Campaign.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		Campaign result = service.hideCampaign(
				CAMPAIGN_ID,
				new AdminModerationCommand(ADMIN_ID, "Unsafe content"));

		assertEquals(CampaignModerationStatus.HIDDEN, result.moderationStatus());
		ArgumentCaptor<ModerationAction> action =
				ArgumentCaptor.forClass(ModerationAction.class);
		verify(actionRepository).save(action.capture());
		assertEquals(ModerationActionType.CAMPAIGN_HIDDEN, action.getValue().actionType());
		assertEquals(ModerationTargetType.CAMPAIGN, action.getValue().targetType());
	}

	@Test
	void restoresCampaignAndRecordsAuditAction() {
		allowActiveAdmin();
		when(campaignRepository.findByIdForUpdate(CAMPAIGN_ID))
				.thenReturn(Optional.of(campaign(CampaignModerationStatus.HIDDEN)));
		when(campaignRepository.save(any(Campaign.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		Campaign result = service.restoreCampaign(
				CAMPAIGN_ID,
				new AdminModerationCommand(ADMIN_ID, "Reviewed"));

		assertEquals(CampaignModerationStatus.VISIBLE, result.moderationStatus());
		ArgumentCaptor<ModerationAction> action =
				ArgumentCaptor.forClass(ModerationAction.class);
		verify(actionRepository).save(action.capture());
		assertEquals(ModerationActionType.CAMPAIGN_RESTORED, action.getValue().actionType());
	}

	@Test
	void delegatesSearchCriteriaAfterAuthorization() {
		allowActiveAdmin();
		AdminCampaignSearchCriteria criteria = new AdminCampaignSearchCriteria(
				"curse", CampaignModerationStatus.VISIBLE, CampaignStatus.RECRUITING, 0, 20);
		PageResult<Campaign> expected = new PageResult<>(
				List.of(campaign(CampaignModerationStatus.VISIBLE)), 0, 20, 1, 1);
		when(adminCampaignRepository.searchCampaigns(criteria)).thenReturn(expected);

		PageResult<Campaign> result = service.searchCampaigns(ADMIN_ID, criteria);

		assertSame(expected, result);
		verify(adminCampaignRepository).searchCampaigns(criteria);
	}

	@Test
	void buildsDashboardFromRepositoryCounters() {
		allowActiveAdmin();
		when(adminUserRepository.countUsers()).thenReturn(10L);
		when(adminUserRepository.countUsersByStatus(UserStatus.ACTIVE)).thenReturn(8L);
		when(adminUserRepository.countUsersByStatus(UserStatus.BLOCKED)).thenReturn(2L);
		when(adminCampaignRepository.countCampaigns()).thenReturn(6L);
		when(adminCampaignRepository.countCampaignsByModerationStatus(
				CampaignModerationStatus.VISIBLE)).thenReturn(5L);
		when(adminCampaignRepository.countCampaignsByModerationStatus(
				CampaignModerationStatus.HIDDEN)).thenReturn(1L);

		AdminDashboard dashboard = service.getDashboard(ADMIN_ID);

		assertEquals(10L, dashboard.totalUsers());
		assertEquals(8L, dashboard.activeUsers());
		assertEquals(2L, dashboard.blockedUsers());
		assertEquals(6L, dashboard.totalCampaigns());
		assertEquals(5L, dashboard.visibleCampaigns());
		assertEquals(1L, dashboard.hiddenCampaigns());
	}

	@Test
	void delegatesAuditSearchCriteriaAfterAuthorization() {
		allowActiveAdmin();
		ModerationActionSearchCriteria criteria = new ModerationActionSearchCriteria(
				ADMIN_ID,
				ModerationTargetType.USER,
				ModerationActionType.USER_BLOCKED,
				USER_ID,
				0,
				20);
		PageResult<ModerationAction> expected =
				new PageResult<>(List.of(), 0, 20, 0, 0);
		when(actionRepository.searchActions(criteria)).thenReturn(expected);

		assertSame(expected, service.searchActions(ADMIN_ID, criteria));
		verify(actionRepository).searchActions(criteria);
	}

	private void allowActiveAdmin() {
		when(userRepository.findById(ADMIN_ID))
				.thenReturn(Optional.of(user(ADMIN_ID, UserRole.ADMIN, UserStatus.ACTIVE)));
	}

	private User user(Long id, UserRole role, UserStatus status) {
		return new User(
				id,
				"user-" + id,
				"user-" + id + "@example.com",
				role,
				null,
				status,
				status == UserStatus.BLOCKED ? "reason" : null,
				status == UserStatus.BLOCKED ? NOW : null,
				NOW,
				NOW,
				NOW);
	}

	private Campaign campaign(CampaignModerationStatus moderationStatus) {
		return new Campaign(
				CAMPAIGN_ID,
				USER_ID,
				"Curse of Strahd",
				"Gothic horror campaign",
				CampaignStatus.RECRUITING,
				CampaignFormat.ONLINE,
				5,
				1,
				10,
				new CampaignSchedule(
						DayOfWeek.FRIDAY,
						LocalTime.of(19, 0),
						ZoneId.of("UTC")),
				"Be respectful",
				moderationStatus,
				moderationStatus == CampaignModerationStatus.HIDDEN ? "reason" : null,
				moderationStatus == CampaignModerationStatus.HIDDEN ? NOW : null,
				NOW,
				NOW);
	}
}
