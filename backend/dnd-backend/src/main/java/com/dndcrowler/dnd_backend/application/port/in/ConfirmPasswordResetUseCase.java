package com.dndcrowler.dnd_backend.application.port.in;

import com.dndcrowler.dnd_backend.application.port.in.command.User.ConfirmPasswordResetCommand;

public interface ConfirmPasswordResetUseCase {
	boolean confirmPasswordReset(ConfirmPasswordResetCommand command);
}
