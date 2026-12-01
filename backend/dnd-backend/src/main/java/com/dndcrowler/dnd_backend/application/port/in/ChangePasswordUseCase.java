package com.dndcrowler.dnd_backend.application.port.in;

import com.dndcrowler.dnd_backend.application.port.in.command.User.ChangePasswordCommand;

public interface ChangePasswordUseCase {
	void changePassword(ChangePasswordCommand command);
}
