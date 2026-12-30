package com.jawais.service;

import com.jawais.domain.Conversation;
import com.jawais.domain.ConversationType;
import com.jawais.domain.Message;
import com.jawais.domain.Organization;
import com.jawais.domain.Role;
import com.jawais.domain.User;
import com.jawais.dto.MessagePageResponse;
import com.jawais.repository.MessageRepository;
import com.jawais.repository.UserRepository;
import com.jawais.security.AuthenticatedUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MessageServiceTest {

    @Mock
    private ConversationService conversationService;

    @Mock
    private MessageRepository messageRepository;

    @Mock
    private UserRepository userRepository;

    private MessageService messageService;
    private AuthenticatedUser currentUser;
    private UUID conversationId;

    @BeforeEach
    void setUp() {
        messageService = new MessageService(conversationService, messageRepository, userRepository);
        currentUser = new AuthenticatedUser(UUID.randomUUID(), UUID.randomUUID(), "om@apex.edu", Role.ADMIN);
        conversationId = UUID.randomUUID();
    }

    @Test
    void getHistory_returnsHasMoreAndOpaqueCursorWhenExtraRowExists() {
        Organization org = new Organization("Apex", "apex");
        User sender = new User(org, "Om", "om@apex.edu", "hash", Role.ADMIN);
        Conversation conv = new Conversation(org, ConversationType.GROUP, "Physics", sender);

        Message m1 = buildMessage(conv, sender, "msg-1");
        Message m2 = buildMessage(conv, sender, "msg-2");
        Message m3 = buildMessage(conv, sender, "msg-3");

        when(conversationService.requireMembership(currentUser, conversationId)).thenReturn(conv);
        when(messageRepository.findLatest(eq(conversationId), any(Pageable.class)))
                .thenReturn(List.of(m1, m2, m3));

        MessagePageResponse page = messageService.getHistory(currentUser, conversationId, null, 2);

        assertThat(page.messages()).hasSize(2);
        assertThat(page.hasMore()).isTrue();
        assertThat(page.nextCursor()).isNotBlank();
    }

    @Test
    void getHistory_throwsOnMalformedCursor() {
        Organization org = new Organization("Apex", "apex");
        User sender = new User(org, "Om", "om@apex.edu", "hash", Role.ADMIN);
        Conversation conv = new Conversation(org, ConversationType.GROUP, "Physics", sender);

        when(conversationService.requireMembership(currentUser, conversationId)).thenReturn(conv);

        assertThatThrownBy(() -> messageService.getHistory(currentUser, conversationId, "not-a-valid-cursor", 20))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("Invalid pagination cursor");
    }

    private Message buildMessage(Conversation conv, User sender, String content) {
        Message msg = new Message(conv, sender, content);
        ReflectionTestUtils.setField(msg, "id", UUID.randomUUID());
        return msg;
    }
}
