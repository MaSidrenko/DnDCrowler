package com.dndcrowler.dnd_backend.application.service.User;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import com.dndcrowler.dnd_backend.application.model.AvatarContent;
import com.dndcrowler.dnd_backend.application.port.in.command.User.UpdateAvatarCommand;
import com.dndcrowler.dnd_backend.application.port.out.User.AvatarStoragePort;
import com.dndcrowler.dnd_backend.application.port.out.User.UserRepositoryPort;
import com.dndcrowler.dnd_backend.application.service.exception.AvatarNotFoundException;
import com.dndcrowler.dnd_backend.application.service.exception.AvatarStorageException;
import com.dndcrowler.dnd_backend.application.service.exception.UserNotFoundException;
import com.dndcrowler.dnd_backend.domain.model.User.User;
import com.dndcrowler.dnd_backend.domain.model.User.UserRole;

@ExtendWith(MockitoExtension.class)
class UserAvatarServiceTest {
	private static final Long USER_ID = 42L;
	private static final String OLD_KEY = "users/42/old.png";
	private static final String NEW_KEY = "users/42/new.png";

	@Mock
	AvatarStoragePort avatarStorage;

	@Mock
	UserRepositoryPort userRepository;

	@Mock
	ApplicationEventPublisher events;

	@InjectMocks
	UserAvatarService service;

	@Test
	void storesAvatarUpdatesUserAndPublishesCleanupEvent() {
		User existing = user(OLD_KEY);
		UpdateAvatarCommand command = new UpdateAvatarCommand(
				USER_ID,
				png(),
				"image/png");
		when(userRepository.findById(USER_ID))
				.thenReturn(Optional.of(existing));
		when(avatarStorage.store(
				USER_ID,
				command.content(),
				command.contentType()))
				.thenReturn(NEW_KEY);
		when(userRepository.save(any(User.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		User result = service.updateAvatar(command);

		assertEquals(NEW_KEY, result.avatarKey());
		assertEquals(existing.id(), result.id());
		ArgumentCaptor<AvatarStorageChangedEvent> eventCaptor =
				ArgumentCaptor.forClass(AvatarStorageChangedEvent.class);
		verify(events).publishEvent(eventCaptor.capture());
		assertEquals(OLD_KEY, eventCaptor.getValue().previousKey());
		assertEquals(NEW_KEY, eventCaptor.getValue().newKey());
		verify(userRepository).save(result);
	}

	@Test
	void doesNotUpdateUserWhenStorageFails() {
		UpdateAvatarCommand command = new UpdateAvatarCommand(
				USER_ID,
				png(),
				"image/png");
		when(userRepository.findById(USER_ID))
				.thenReturn(Optional.of(user(OLD_KEY)));
		when(avatarStorage.store(
				USER_ID,
				command.content(),
				command.contentType()))
				.thenThrow(new AvatarStorageException("storage failed"));

		assertThrows(
				AvatarStorageException.class,
				() -> service.updateAvatar(command));
		verify(userRepository, never()).save(any());
		verifyNoInteractions(events);
	}

	@Test
	void loadsCurrentAvatar() {
		AvatarContent expected = new AvatarContent(png(), "image/png");
		when(userRepository.findById(USER_ID))
				.thenReturn(Optional.of(user(OLD_KEY)));
		when(avatarStorage.load(OLD_KEY)).thenReturn(expected);

		AvatarContent result = service.getAvatar(USER_ID);

		assertArrayEquals(expected.content(), result.content());
		assertEquals(expected.contentType(), result.contentType());
	}

	@Test
	void rejectsReadingWhenUserHasNoAvatar() {
		when(userRepository.findById(USER_ID))
				.thenReturn(Optional.of(user(null)));

		assertThrows(
				AvatarNotFoundException.class,
				() -> service.getAvatar(USER_ID));
		verifyNoInteractions(avatarStorage);
	}

	@Test
	void clearsAvatarAndPublishesDeletionEvent() {
		User existing = user(OLD_KEY);
		when(userRepository.findById(USER_ID))
				.thenReturn(Optional.of(existing));
		when(userRepository.save(any(User.class)))
				.thenAnswer(invocation -> invocation.getArgument(0));

		User result = service.deleteAvatar(USER_ID);

		assertNull(result.avatarKey());
		ArgumentCaptor<AvatarStorageChangedEvent> eventCaptor =
				ArgumentCaptor.forClass(AvatarStorageChangedEvent.class);
		verify(events).publishEvent(eventCaptor.capture());
		assertEquals(OLD_KEY, eventCaptor.getValue().previousKey());
		assertNull(eventCaptor.getValue().newKey());
		verify(userRepository).save(result);
	}

	@Test
	void returnsExistingUserWhenAvatarIsAlreadyMissing() {
		User existing = user(null);
		when(userRepository.findById(USER_ID))
				.thenReturn(Optional.of(existing));

		assertSame(existing, service.deleteAvatar(USER_ID));
		verify(userRepository, never()).save(any());
		verifyNoInteractions(avatarStorage, events);
	}

	@Test
	void rejectsAvatarOperationsForMissingUser() {
		when(userRepository.findById(USER_ID))
				.thenReturn(Optional.empty());

		assertThrows(
				UserNotFoundException.class,
				() -> service.deleteAvatar(USER_ID));
		verifyNoInteractions(avatarStorage, events);
	}

	private User user(String avatarKey) {
		Instant now = Instant.parse("2026-01-01T10:00:00Z");
		return new User(
				USER_ID,
				"alice",
				"alice@example.com",
				UserRole.USER,
				avatarKey,
				now,
				now,
				now);
	}

	private byte[] png() {
		return new byte[] {
				(byte) 0x89,
				'P', 'N', 'G',
				0x0D, 0x0A, 0x1A, 0x0A,
				0x00
		};
	}
}
