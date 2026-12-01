package com.dndcrowler.dnd_backend.adapter.out.Email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

import com.dndcrowler.dnd_backend.application.port.out.Password.PasswordResetEmailSenderPort;

@Component
public class SmtpPasswordResetEmailSenderAdapter
		implements PasswordResetEmailSenderPort {
	private static final Logger log = LoggerFactory.getLogger(
			SmtpPasswordResetEmailSenderAdapter.class);

	private final JavaMailSender mailSender;
	private final String from;

	public SmtpPasswordResetEmailSenderAdapter(
			JavaMailSender mailSender,
			@Value("${app.mail.from}") String from) {
		this.mailSender = mailSender;
		this.from = from;
	}

	@Override
	public void sendPasswordResetCode(String email, String code) {
		SimpleMailMessage message = new SimpleMailMessage();
		message.setFrom(from);
		message.setTo(email);
		message.setSubject("Сброс пароля");
		message.setText(
				"Ваш код для сброса пароля: " + code
						+ "\nКод действует 5 минут.");

		try {
			mailSender.send(message);
			log.info("Password reset email sent to {}", maskEmail(email));
		} catch (MailException exception) {
			log.error(
					"Password reset email delivery failed for {}",
					maskEmail(email));
			throw exception;
		}
	}

	private static String maskEmail(String email) {
		int separator = email.indexOf('@');
		if (separator <= 1) {
			return "***";
		}
		return email.charAt(0) + "***" + email.substring(separator);
	}
}
