package com.dndcrowler.dnd_backend.adapter.out.persistence.moderation;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import com.dndcrowler.dnd_backend.application.model.PageResult;
import com.dndcrowler.dnd_backend.application.port.in.query.ModerationActionSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.out.Admin.ModerationActionRepositoryPort;
import com.dndcrowler.dnd_backend.domain.model.Moderation.ModerationAction;

@Repository
public class ModerationActionPersistenceAdapter
		implements ModerationActionRepositoryPort {
	private final SpringDataModerationActionRepository repository;

	public ModerationActionPersistenceAdapter(
			SpringDataModerationActionRepository repository) {
		this.repository = repository;
	}

	@Override
	public ModerationAction save(ModerationAction action) {
		return repository.saveAndFlush(
				new ModerationActionJpaEntity(action)).toDomain();
	}

	@Override
	public PageResult<ModerationAction> searchActions(
			ModerationActionSearchCriteria criteria) {
		Specification<ModerationActionJpaEntity> specification =
				Specification.unrestricted();

		if (criteria.adminId() != null) {
			specification = specification.and(
					(root, query, cb) -> cb.equal(
							root.get("adminId"),
							criteria.adminId()));
		}
		if (criteria.targetType() != null) {
			specification = specification.and(
					(root, query, cb) -> cb.equal(
							root.get("targetType"),
							criteria.targetType()));
		}
		if (criteria.actionType() != null) {
			specification = specification.and(
					(root, query, cb) -> cb.equal(
							root.get("actionType"),
							criteria.actionType()));
		}
		if (criteria.targetId() != null) {
			specification = specification.and(
					(root, query, cb) -> cb.equal(
							root.get("targetId"),
							criteria.targetId()));
		}

		Page<ModerationActionJpaEntity> result = repository.findAll(
				specification,
				PageRequest.of(
						criteria.page(),
						criteria.size(),
						Sort.by(Sort.Direction.DESC, "createdAt")));
		return new PageResult<>(
				result.getContent().stream()
						.map(ModerationActionJpaEntity::toDomain)
						.toList(),
				result.getNumber(),
				result.getSize(),
				result.getTotalElements(),
				result.getTotalPages());
	}
}
