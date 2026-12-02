package com.dndcrowler.dnd_backend.adapter.out.persistence.user;

import java.util.Optional;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import com.dndcrowler.dnd_backend.domain.model.User.UserStatus;

public interface SpringDataUserRepository
		extends JpaRepository<UserJpaEntity, Long>,
		JpaSpecificationExecutor<UserJpaEntity> {
	boolean existsByEmail(String email);
	Optional<UserJpaEntity> findByEmail(String email);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("SELECT u FROM UserJpaEntity u WHERE u.email = :email")
	Optional<UserJpaEntity> findByEmailForUpdate(@Param("email") String email);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("SELECT u FROM UserJpaEntity u WHERE u.id = :userId")
	Optional<UserJpaEntity> findByIdForUpdate(@Param("userId") Long userId);

	long countByAccountStatus(UserStatus status);
}
