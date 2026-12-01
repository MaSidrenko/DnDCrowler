package com.dndcrowler.dnd_backend.adapter.out.persistence.password;

import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SpringDataPasswordCredentialsRepository extends JpaRepository<PasswordCredentialsJpaEntity, Long> {

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("""
			SELECT credentials
			FROM PasswordCredentialsJpaEntity credentials
			WHERE credentials.userId = :userId
			""")
	Optional<PasswordCredentialsJpaEntity> findByUserIdForUpdate(
			@Param("userId") Long userId);
}
