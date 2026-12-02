package com.dndcrowler.dnd_backend.adapter.out.persistence.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.OffsetDateTime;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

import com.dndcrowler.dnd_backend.application.model.PageResult;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminCampaignSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminUserSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.in.query.ModerationActionSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.out.Admin.AdminCampaignRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.Admin.AdminUserRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.Admin.ModerationActionRepositoryPort;
import com.dndcrowler.dnd_backend.domain.model.Campaign.Campaign;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignModerationStatus;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignStatus;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationAction;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationActionType;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationTargetType;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

@Testcontainers
@SpringBootTest
@ActiveProfiles("test")
class AdminPersistenceIntegrationTest {
	@Container
	@ServiceConnection
	static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:18")
			.withDatabaseName("testdb")
			.withUsername("testuser")
			.withPassword("testpass");

	private final AdminUserRepositoryPort userRepository;
	private final AdminCampaignRepositoryPort campaignRepository;
	private final ModerationActionRepositoryPort actionRepository;
	private final JdbcTemplate jdbcTemplate;

	@Autowired
	AdminPersistenceIntegrationTest(
			AdminUserRepositoryPort userRepository,
			AdminCampaignRepositoryPort campaignRepository,
			ModerationActionRepositoryPort actionRepository,
			JdbcTemplate jdbcTemplate) {
		this.userRepository = userRepository;
		this.campaignRepository = campaignRepository;
		this.actionRepository = actionRepository;
		this.jdbcTemplate = jdbcTemplate;
	}

	@BeforeEach
	void cleanDatabase() {
		jdbcTemplate.update("DELETE FROM moderation_actions");
		jdbcTemplate.update("DELETE FROM campaigns");
		jdbcTemplate.update("DELETE FROM users");
	}

	@Test
	@Transactional
	void filtersUsersAndLoadsTargetForUpdate() {
		Long aliceId = insertUser(
				"Alice", "alice@example.com", UserRole.USER, UserStatus.ACTIVE);
		insertUser(
				"Bob", "bob@example.com", UserRole.USER, UserStatus.BLOCKED);
		insertUser(
				"Administrator", "admin@example.com", UserRole.ADMIN, UserStatus.ACTIVE);

		PageResult<User> result = userRepository.searchUsers(
				new AdminUserSearchCriteria(
						"ALICE", UserStatus.ACTIVE, UserRole.USER, 0, 10));

		assertEquals(1, result.totalElements());
		assertEquals(aliceId, result.content().getFirst().id());
		assertEquals(3, userRepository.countUsers());
		assertEquals(2, userRepository.countUsersByStatus(UserStatus.ACTIVE));
		assertTrue(userRepository.findByIdForUpdate(aliceId).isPresent());
	}

	@Test
	void filtersCampaignsByTextStatusAndModerationState() {
		Long gameMasterId = insertUser(
				"Master", "master@example.com", UserRole.USER, UserStatus.ACTIVE);
		Long matchingId = insertCampaign(
				gameMasterId,
				"Dragon Hunt",
				CampaignStatus.RECRUITING,
				CampaignModerationStatus.HIDDEN);
		insertCampaign(
				gameMasterId,
				"Quiet Village",
				CampaignStatus.DRAFT,
				CampaignModerationStatus.VISIBLE);

		PageResult<Campaign> result = campaignRepository.searchCampaigns(
				new AdminCampaignSearchCriteria(
						"dragon",
						CampaignModerationStatus.HIDDEN,
						CampaignStatus.RECRUITING,
						0,
						10));

		assertEquals(1, result.totalElements());
		assertEquals(matchingId, result.content().getFirst().id());
		assertEquals(2, campaignRepository.countCampaigns());
		assertEquals(
				1,
				campaignRepository.countCampaignsByModerationStatus(
						CampaignModerationStatus.HIDDEN));
	}

	@Test
	void savesAndFiltersModerationAudit() {
		Long adminId = insertUser(
				"Admin", "admin@example.com", UserRole.ADMIN, UserStatus.ACTIVE);
		Long targetId = insertUser(
				"Target", "target@example.com", UserRole.USER, UserStatus.ACTIVE);

		ModerationAction saved = actionRepository.save(ModerationAction.create(
				adminId,
				ModerationTargetType.USER,
				targetId,
				ModerationActionType.USER_BLOCKED,
				"spam"));

		assertNotNull(saved.id());
		PageResult<ModerationAction> result = actionRepository.searchActions(
				new ModerationActionSearchCriteria(
						adminId,
						ModerationTargetType.USER,
						ModerationActionType.USER_BLOCKED,
						targetId,
						0,
						10));
		assertEquals(1, result.totalElements());
		assertEquals(saved.id(), result.content().getFirst().id());
	}

	private Long insertUser(
			String username,
			String email,
			UserRole role,
			UserStatus status) {
		OffsetDateTime now = OffsetDateTime.now();
		return jdbcTemplate.queryForObject("""
				INSERT INTO users (
				    username, email, role, account_status,
				    moderation_reason, blocked_at,
				    created_at, updated_at, email_verified_at
				)
				VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
				RETURNING id
				""",
				Long.class,
				username,
				email,
				role.name(),
				status.name(),
				status == UserStatus.BLOCKED ? "reason" : null,
				status == UserStatus.BLOCKED ? now : null,
				now,
				now,
				now);
	}

	private Long insertCampaign(
			Long gameMasterId,
			String name,
			CampaignStatus status,
			CampaignModerationStatus moderationStatus) {
		OffsetDateTime now = OffsetDateTime.now();
		return jdbcTemplate.queryForObject("""
				INSERT INTO campaigns (
				    game_master_id, name, description, status, format,
				    max_player_count, min_level, max_level,
				    schedule_day_of_week, schedule_start_time, schedule_time_zone,
				    requirements, moderation_status, moderation_reason, moderated_at,
				    created_at, updated_at
				)
				VALUES (?, ?, ?, ?, 'ONLINE', 5, 1, 10,
				        'FRIDAY', '19:00:00', 'UTC', ?, ?, ?, ?, ?, ?)
				RETURNING id
				""",
				Long.class,
				gameMasterId,
				name,
				"Description for " + name,
				status.name(),
				"Be respectful",
				moderationStatus.name(),
				moderationStatus == CampaignModerationStatus.HIDDEN ? "reason" : null,
				moderationStatus == CampaignModerationStatus.HIDDEN ? now : null,
				now,
				now);
	}
}
