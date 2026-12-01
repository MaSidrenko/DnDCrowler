package com.dndcrowler.dnd_backend.application.service.User;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.dndcrowler.dnd_backend.application.port.out.User.AvatarStoragePort;

@Component
public class AvatarStorageCleanupListener {
	private static final Logger log = LoggerFactory
	.getLogger(AvatarStorageCleanupListener.class);

	private final AvatarStoragePort avatarStorage;

	public AvatarStorageCleanupListener(AvatarStoragePort avatarStorage) {
		this.avatarStorage = avatarStorage;
	}

	@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
	public void afterCommit(AvatarStorageChangedEvent event) {
		String previousKey = event.previousKey();

		if (previousKey == null ||
				previousKey.equals(event.newKey())) {
			return;
		}

		try {
			avatarStorage.delete(previousKey);
		} catch (RuntimeException exception) {
			log.warn("Failed to delete previous user avatar", exception);
		}
	}

	@TransactionalEventListener(phase = TransactionPhase.AFTER_ROLLBACK)
	public void afterRollback(AvatarStorageChangedEvent event) {
		String newKey = event.newKey();

		if (newKey == null) {
			return;
		}

		try {
			avatarStorage.delete(newKey);
		} catch (RuntimeException e) {
			log.warn("Failed to clean up uploaded avatar", e);
		}
	}

}
