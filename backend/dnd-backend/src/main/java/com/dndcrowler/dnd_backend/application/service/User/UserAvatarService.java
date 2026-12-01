package com.dndcrowler.dnd_backend.application.service.User;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dndcrowler.dnd_backend.application.model.AvatarContent;
import com.dndcrowler.dnd_backend.application.port.in.UserAvatarUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.User.UpdateAvatarCommand;
import com.dndcrowler.dnd_backend.application.port.out.User.AvatarStoragePort;
import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.application.service.exception.AvatarNotFoundException;
import com.dndcrowler.dnd_backend.application.service.exception.UserNotFoundException;
import com.dndcrowler.dnd_backend.domain.model.User.User;

@Service
public class UserAvatarService implements UserAvatarUseCase {
	private static final Logger log = LoggerFactory
			.getLogger(UserAvatarService.class);

	private final AvatarStoragePort avatarStorage;
	private final UserRepositoryPort userRepository;
	private final ApplicationEventPublisher events;

	public UserAvatarService(AvatarStoragePort avatarStorage,
			UserRepositoryPort userRepository,
			ApplicationEventPublisher events) {
		this.avatarStorage = avatarStorage;
		this.userRepository = userRepository;
		this.events = events;
	}

	@Override
	@Transactional
	public User updateAvatar(UpdateAvatarCommand command) {
		User user = findUser(command.currentUserId());

		String previousKey = user.avatarKey();
		String newKey = avatarStorage.store(user.id(),
				command.content(),
				command.contentType());

		events.publishEvent(
				new AvatarStorageChangedEvent(previousKey, newKey));
		User savedUser = userRepository.save(
				user.changeAvatar(newKey));

		log.info("User avatar updated: userId={}", savedUser.id());

		return savedUser;

	}

	@Override
	@Transactional(readOnly = true)
	public AvatarContent getAvatar(Long currentUserId) {
		User user = findUser(currentUserId);

		if (user.avatarKey() == null) {
			throw new AvatarNotFoundException();
		}

		return avatarStorage.load(user.avatarKey());
	}

	@Override
	@Transactional
	public User deleteAvatar(Long currentUserId) {
		User user = findUser(currentUserId);

		if (user.avatarKey() == null) {
			return user;
		}

		events.publishEvent(
				new AvatarStorageChangedEvent(user.avatarKey(), null));

		User savedUser = userRepository.save(
				user.changeAvatar(null));

		log.info("User avatar deleted: userId={}", savedUser.id());

		return savedUser;
	}

	private User findUser(Long userId) {
		if (userId == null || userId <= 0) {
			throw new IllegalArgumentException(
					"Current user ID must be positive");
		}

		return userRepository.findById(userId)
				.orElseThrow(() -> new UserNotFoundException(userId));
	}

}
