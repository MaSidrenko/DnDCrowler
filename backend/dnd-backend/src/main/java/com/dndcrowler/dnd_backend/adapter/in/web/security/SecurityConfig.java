package com.dndcrowler.dnd_backend.adapter.in.web.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.csrf.CsrfFilter;

import jakarta.servlet.DispatcherType;

@Configuration
@EnableWebSecurity
public class SecurityConfig {
	private final LoginAuthenticationProvider loginAuthenticationProvider;
	private final BlockedUserFilter blockedUserFilter;

	public SecurityConfig(
			LoginAuthenticationProvider loginAuthenticationProvider,
			BlockedUserFilter blockedUserFilter) {
		this.loginAuthenticationProvider = loginAuthenticationProvider;
		this.blockedUserFilter = blockedUserFilter;
	}

	@Bean
	AuthenticationManager authenticationManager() {
		return new ProviderManager(loginAuthenticationProvider);
	}

	@Bean
	SecurityContextRepository securityContextRepository() {
		return new HttpSessionSecurityContextRepository();
	}

	@Bean
	SessionAuthenticationStrategy sessionAuthenticationStrategy() {
		return new ChangeSessionIdAuthenticationStrategy();
	}

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
		http
				.authenticationManager(authenticationManager())
				.authorizeHttpRequests(authorize -> authorize
						.dispatcherTypeMatchers(
								DispatcherType.ERROR)
						.permitAll()
						.requestMatchers(
								HttpMethod.POST,
								"/api/auth/register",
								"/api/auth/email/confirm",
								"/api/auth/email/resend",
								"/api/auth/password/reset/request",
								"/api/auth/password/reset/confirm",
								"/api/auth/login")
						.permitAll()
						.requestMatchers(
								HttpMethod.GET,
								"/api/auth/csrf")
						.permitAll()
						.requestMatchers(
								HttpMethod.GET,
								"/api/campaigns/public",
								"/api/campaigns/public/**")
						.permitAll()
						.requestMatchers(
								HttpMethod.GET,
								"/api/characters/public",
								"/api/characters/public/**")
						.permitAll()
						.requestMatchers(
								"/v3/api-docs",
								"/v3/api-docs/**",
								"/swagger-ui/**",
								"/swagger-ui.html")
						.permitAll()
						.requestMatchers("/api/admin/**")
						.hasRole("ADMIN")
						.anyRequest().authenticated())
				.sessionManagement(session -> session
						.sessionCreationPolicy(
								SessionCreationPolicy.IF_REQUIRED))
				.csrf(csrf -> csrf
						.ignoringRequestMatchers(
								PathPatternRequestMatcher.pathPattern(
										HttpMethod.POST,
										"/api/auth/register"),
								PathPatternRequestMatcher.pathPattern(
										HttpMethod.POST,
										"/api/auth/email/confirm"),
								PathPatternRequestMatcher.pathPattern(
										HttpMethod.POST,
										"/api/auth/email/resend"),
								PathPatternRequestMatcher.pathPattern(
										HttpMethod.POST,
										"/api/auth/password/reset/request"),
								PathPatternRequestMatcher.pathPattern(
										HttpMethod.POST,
										"/api/auth/password/reset/confirm")))
				.formLogin(AbstractHttpConfigurer::disable)
				.httpBasic(AbstractHttpConfigurer::disable)
				.securityContext(security -> security
						.securityContextRepository(
								securityContextRepository())
						.requireExplicitSave(true))
				.logout(logout -> logout
						.logoutUrl("/api/auth/logout")
						.logoutSuccessHandler(
								new HttpStatusReturningLogoutSuccessHandler(
										HttpStatus.NO_CONTENT))
						.invalidateHttpSession(true)
						.clearAuthentication(true)
						.deleteCookies("JSESSIONID"))
				.exceptionHandling(exceptions -> exceptions
						.authenticationEntryPoint(
								new HttpStatusEntryPoint(
										HttpStatus.UNAUTHORIZED)))
				.addFilterAfter(blockedUserFilter, CsrfFilter.class);

		return http.build();
	}
}
