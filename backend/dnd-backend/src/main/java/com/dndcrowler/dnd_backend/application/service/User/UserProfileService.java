package com.dndcrowler.dnd_backend.application.service.User;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.dndcrowler.dnd_backend.application.port.in.UserProfileUseCase;
import com.dndcrowler.dnd_backend.application.port.in.command.User.UpdateProfileCommand;
import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.application.service.exception.UserNotFoundException;
import com.dndcrowler.dnd_backend.domain.model.User.User;

@Service
public class UserProfileService implements UserProfileUseCase {
	private static final Logger log = LoggerFactory.getLogger(UserProfileService.class);

	private final UserRepositoryPort userRepository;

	public UserProfileService(
			UserRepositoryPort userRepository) {
		this.userRepository = userRepository;
	}

	@Override
	@Transactional(readOnly = true)
	public User getMyProfile(Long currentUserId) {
		User user = userRepository.findById(currentUserId)
				.orElseThrow(() -> new UserNotFoundException(currentUserId));

		return user;
	}

	@Override
	@Transactional
	public User updateMyProfile(UpdateProfileCommand command) {
		User user = userRepository.findById(command.currentUserId())
				.orElseThrow(() -> new UserNotFoundException(command.currentUserId()));

		User updatedUser = user.changeUsername(command.username());
		User savedUser = userRepository.save(updatedUser);

		log.info("User profile updated: userId={}", savedUser.id());

		return savedUser;
	}

}
