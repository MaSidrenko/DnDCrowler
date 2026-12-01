package com.dndcrowler.dnd_backend.application.port.in;

import com.dndcrowler.dnd_backend.application.port.in.command.User.RequestPasswordResetCommand;

public interface RequestPasswordResetUseCase {
	void requestPasswordReset(RequestPasswordResetCommand command);
}
