package com.dndcrowler.dnd_backend.adapter.out.persistence.moderation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface SpringDataModerationActionRepository
		extends JpaRepository<ModerationActionJpaEntity, Long>,
		JpaSpecificationExecutor<ModerationActionJpaEntity> {
}
