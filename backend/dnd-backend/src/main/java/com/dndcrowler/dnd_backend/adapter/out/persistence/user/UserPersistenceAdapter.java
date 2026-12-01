package com.dndcrowler.dnd_backend.adapter.out.persistence.user;

import java.util.Optional;
import java.util.Locale;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Repository;

import com.dndcrowler.dnd_backend.application.model.PageResult;
import com.dndcrowler.dnd_backend.application.port.in.query.AdminUserSearchCriteria;
import com.dndcrowler.dnd_backend.application.port.out.Admin.AdminUserRepositoryPort;
import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.application.service.exception.EmailAlreadyRegisteredException;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

@Repository
public class UserPersistenceAdapter
		implements UserRepositoryPort, AdminUserRepositoryPort {
	private final SpringDataUserRepository repository;

	public UserPersistenceAdapter(SpringDataUserRepository repository) {
		this.repository = repository;
	}

	@Override
	public boolean existsByEmail(String email) {
		return repository.existsByEmail(email);
	}

	@Override
	public User save(User user) {
		try {
			return repository.saveAndFlush(new UserJpaEntity(user)).toDomain();
		} catch (DataIntegrityViolationException exception) {
			if (isDuplicateEmail(exception)) {
				throw new EmailAlreadyRegisteredException();
			}
			throw exception;
		}
	}

	@Override
	public Optional<User> findById(Long id) {
		return repository.findById(id).map(UserJpaEntity::toDomain);
	}

	private boolean isDuplicateEmail(DataIntegrityViolationException exception) {
		for (Throwable cause = exception; cause != null; cause = cause.getCause()) {
			if (cause instanceof ConstraintViolationException violation
					&& "UK_users_email".equalsIgnoreCase(violation.getConstraintName())) {
				return true;
			}
		}
		return false;
	}

	@Override
	public Optional<User> findByEmail(String email) {
		return repository.findByEmail(email).map(UserJpaEntity::toDomain);
	}

	@Override
	public Optional<User> findByEmailForUpdate(String email) {
		return repository.findByEmailForUpdate(email).map(UserJpaEntity::toDomain);
	}

	@Override
	public Optional<User> findByIdForUpdate(Long userId) {
		return repository.findByIdForUpdate(userId)
				.map(UserJpaEntity::toDomain);
	}

	@Override
	public PageResult<User> searchUsers(
			AdminUserSearchCriteria criteria) {
		Specification<UserJpaEntity> specification =
				Specification.unrestricted();

		if (criteria.query() != null) {
			String pattern = "%"
					+ criteria.query().toLowerCase(Locale.ROOT)
					+ "%";
			specification = specification.and(
					(root, query, cb) -> cb.or(
							cb.like(cb.lower(root.get("username")), pattern),
							cb.like(cb.lower(root.get("email")), pattern)));
		}
		if (criteria.status() != null) {
			specification = specification.and(
					(root, query, cb) -> cb.equal(
							root.get("accountStatus"),
							criteria.status()));
		}
		if (criteria.role() != null) {
			specification = specification.and(
					(root, query, cb) -> cb.equal(
							root.get("role"),
							criteria.role()));
		}

		Page<UserJpaEntity> result = repository.findAll(
				specification,
				PageRequest.of(
						criteria.page(),
						criteria.size(),
						Sort.by(Sort.Direction.DESC, "createdAt")));
		return new PageResult<>(
				result.getContent().stream()
						.map(UserJpaEntity::toDomain)
						.toList(),
				result.getNumber(),
				result.getSize(),
				result.getTotalElements(),
				result.getTotalPages());
	}

	@Override
	public long countUsers() {
		return repository.count();
	}

	@Override
	public long countUsersByStatus(UserStatus status) {
		return repository.countByAccountStatus(status);
	}

}
