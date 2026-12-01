package com.dndcrowler.dnd_backend.application.port.out.Password;

public interface PasswordResetEmailSenderPort {
	void sendPasswordResetCode(String email, String code);
}
