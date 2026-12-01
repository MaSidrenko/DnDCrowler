package com.dndcrowler.dnd_backend.adapter.out.persistence.Campaign;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Repository;

import com.dndcrowler.dnd_backend.application.port.in.query.CampaignSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminCampaignSearchCriteria;
import com.dndcrowler.dnd_backend.application.model.PageResult;
import com.dndcrowler.dnd_backend.application.port.out.Admin.AdminCampaignRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.Campaign.CampaignRepositoryPort;
import com.dndcrowler.dnd_backend.domain.model.Campaign.Campaign;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignStatus;
import com.dndcrowler.dnd_backend.domain.model.Campaign.CampaignModerationStatus;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

@Repository
public class CampaignPersistenceAdapter
		implements CampaignRepositoryPort, AdminCampaignRepositoryPort {
	private static final Set<CampaignStatus> PUBLIC_STATUSES = Set.of(
			CampaignStatus.RECRUITING,
			CampaignStatus.FULL,
			CampaignStatus.IN_PROGRESS,
			CampaignStatus.COMPLETED);
	private final SpringDataCampaignRepository repository;
	private final EntityManager entityManager;

	public CampaignPersistenceAdapter(
			SpringDataCampaignRepository repository,
			EntityManager entityManager) {
		this.repository = repository;
		this.entityManager = entityManager;
	}

	@Override
	public Campaign save(Campaign campaign) {
		return repository.saveAndFlush(new CampaignJpaEntity(campaign)).toDomain();
	}

	@Override
	public Optional<Campaign> findById(Long campaignId) {
		return repository.findById(campaignId).map(CampaignJpaEntity::toDomain);
	}

	@Override
	public Optional<Campaign> findPubliclyVisibleById(Long campaignId) {
		return repository.findByIdAndStatusInAndModerationStatus(
				campaignId,
				PUBLIC_STATUSES,
				CampaignModerationStatus.VISIBLE)
				.map(CampaignJpaEntity::toDomain);
	}

	@Override
	public List<Campaign> findByGameMasterId(Long gameMasterId) {
		return repository.findByGameMasterId(gameMasterId).stream()
				.map(CampaignJpaEntity::toDomain).toList();
	}

	@Override
	public List<Campaign> searchRecruiting(CampaignSearchCriteria criteria) {
		Specification<CampaignJpaEntity> specification = (root, query, cb) -> cb.equal(
				root.get("status"),
				CampaignStatus.RECRUITING);
		specification = specification.and(
				(root, query, cb) -> cb.equal(
						root.get("moderationStatus"),
						CampaignModerationStatus.VISIBLE));

		if (criteria.name() != null) {
			String namePattern = "%"
					+ criteria.name().toLowerCase(Locale.ROOT)
					+ "%";

			specification = specification.and(
					(root, query, cb) -> cb.like(
							cb.lower(root.get("name")),
							namePattern));
		}

		if (criteria.format() != null) {
			specification = specification.and(
					(root, query, cb) -> cb.equal(
							root.get("format"),
							criteria.format()));
		}

		if (criteria.characterLevel() != null) {
			specification = specification.and(
					(root, query, cb) -> cb.and(
							cb.lessThanOrEqualTo(root.get("minLevel"), criteria.characterLevel()),
							cb.greaterThanOrEqualTo(root.get("maxLevel"), criteria.characterLevel())));
		}

		if (criteria.dayOfWeek() != null) {
			specification = specification.and(
					(root, query, cb) -> cb.equal(
							root.get("schedule").get("dayOfWeek"),
							criteria.dayOfWeek()));
		}

		return repository.findAll(specification)
				.stream()
				.map(CampaignJpaEntity::toDomain)
				.toList();
	}

	@Override
	public Optional<Campaign> findByIdForUpdate(Long campaignId) {
		CampaignJpaEntity entity = entityManager.find(
				CampaignJpaEntity.class,
				campaignId,
				LockModeType.PESSIMISTIC_WRITE);

		return Optional.ofNullable(entity)
				.map(CampaignJpaEntity::toDomain);
	}

	@Override
	public PageResult<Campaign> searchCampaigns(
			AdminCampaignSearchCriteria criteria) {
		Specification<CampaignJpaEntity> specification =
				Specification.unrestricted();

		if (criteria.query() != null) {
			String pattern = "%"
					+ criteria.query().toLowerCase(Locale.ROOT)
					+ "%";
			specification = specification.and(
					(root, query, cb) -> cb.or(
							cb.like(cb.lower(root.get("name")), pattern),
							cb.like(cb.lower(root.get("description")), pattern)));
		}
		if (criteria.moderationStatus() != null) {
			specification = specification.and(
					(root, query, cb) -> cb.equal(
							root.get("moderationStatus"),
							criteria.moderationStatus()));
		}
		if (criteria.campaignStatus() != null) {
			specification = specification.and(
					(root, query, cb) -> cb.equal(
							root.get("status"),
							criteria.campaignStatus()));
		}

		Page<CampaignJpaEntity> result = repository.findAll(
				specification,
				PageRequest.of(
						criteria.page(),
						criteria.size(),
						Sort.by(Sort.Direction.DESC, "createdAt")));
		return new PageResult<>(
				result.getContent().stream()
						.map(CampaignJpaEntity::toDomain)
						.toList(),
				result.getNumber(),
				result.getSize(),
				result.getTotalElements(),
				result.getTotalPages());
	}

	@Override
	public long countCampaigns() {
		return repository.count();
	}

	@Override
	public long countCampaignsByModerationStatus(
			CampaignModerationStatus status) {
		return repository.countByModerationStatus(status);
	}
}
