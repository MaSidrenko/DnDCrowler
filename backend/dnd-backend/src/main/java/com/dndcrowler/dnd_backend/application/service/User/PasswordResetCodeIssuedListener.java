package com.dndcrowler.dnd_backend.application.service.User;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordResetEmailSenderPort;

@Component
public class PasswordResetCodeIssuedListener {
	private final PasswordResetEmailSenderPort emailSender;

	public PasswordResetCodeIssuedListener(
			PasswordResetEmailSenderPort emailSender) {
		this.emailSender = emailSender;
	}

	@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
	public void onCodeIssued(PasswordResetCodeIssuedEvent event) {
		emailSender.sendPasswordResetCode(event.email(), event.code());
	}
}
