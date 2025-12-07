import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import NavigationBar from '../components/navigationbar.jsx';
import {
  Box,
  Typography,
  Paper,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Divider,
  TextField,
  IconButton,
  Button
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import MessageIcon from '@mui/icons-material/Message';
import PersonIcon from '@mui/icons-material/Person';

const API_URL = 'http://localhost:8080';

export default function MessagesPage() {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [groupedMessages, setGroupedMessages] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedReceiver, setSelectedReceiver] = useState(null);
  const [newMessage, setNewMessage] = useState('');

  useEffect(() => {
    fetchMessages();
  }, []);

  useEffect(() => {
    // Group messages by receiver
    const grouped = messages.reduce((acc, msg) => {
      const receiverId = msg.to || 'unknown';
      if (!acc[receiverId]) {
        acc[receiverId] = [];
      }
      acc[receiverId].push(msg);
      return acc;
    }, {});
    setGroupedMessages(grouped);
  }, [messages]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/messages`, {
        credentials: 'include'
      });
      const data = await response.json();
      if (Array.isArray(data)) {
        setMessages(data);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedReceiver) return;

    // Note: API for sending messages might need to be implemented
    // For now, just show a placeholder
    alert('Chức năng gửi tin nhắn đang được phát triển');
    setNewMessage('');
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleString('vi-VN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return dateString;
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5' }}>
      <NavigationBar />
      
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
        {/* Header */}
        <Box sx={{ mb: 3 }}>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            Tin nhắn
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Quản lý tin nhắn của bạn
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 2, height: 'calc(100vh - 250px)' }}>
          {/* Conversations List */}
          <Paper sx={{ width: 300, p: 2, overflow: 'auto' }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Cuộc trò chuyện
            </Typography>
            {Object.keys(groupedMessages).length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <MessageIcon sx={{ fontSize: 48, color: '#ccc', mb: 1 }} />
                <Typography variant="body2" color="text.secondary">
                  Chưa có tin nhắn
                </Typography>
              </Box>
            ) : (
              <List>
                {Object.entries(groupedMessages).map(([receiverId, msgs]) => {
                  const lastMessage = msgs[msgs.length - 1];
                  return (
                    <ListItem
                      key={receiverId}
                      button
                      selected={selectedReceiver === receiverId}
                      onClick={() => setSelectedReceiver(receiverId)}
                      sx={{
                        mb: 1,
                        borderRadius: 1,
                        '&.Mui-selected': {
                          bgcolor: '#e3f2fd',
                          '&:hover': { bgcolor: '#e3f2fd' }
                        }
                      }}
                    >
                      <ListItemAvatar>
                        <Avatar>
                          <PersonIcon />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={lastMessage.to || `Người nhận ${receiverId}`}
                        secondary={
                          <Box>
                            <Typography variant="caption" noWrap sx={{ display: 'block' }}>
                              {lastMessage.message}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {formatDate(lastMessage.date)}
                            </Typography>
                          </Box>
                        }
                      />
                    </ListItem>
                  );
                })}
              </List>
            )}
          </Paper>

          {/* Messages View */}
          <Paper sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {selectedReceiver ? (
              <>
                {/* Messages */}
                <Box sx={{ flex: 1, p: 2, overflow: 'auto', bgcolor: '#fafafa' }}>
                  {groupedMessages[selectedReceiver]?.map((msg, index) => (
                    <Box
                      key={index}
                      sx={{
                        mb: 2,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start'
                      }}
                    >
                      <Paper
                        sx={{
                          p: 1.5,
                          maxWidth: '70%',
                          bgcolor: 'white',
                          boxShadow: 1
                        }}
                      >
                        <Typography variant="body2">{msg.message}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                          {formatDate(msg.date)}
                        </Typography>
                      </Paper>
                    </Box>
                  ))}
                </Box>

                {/* Input */}
                <Box sx={{ p: 2, borderTop: '1px solid #eee' }}>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <TextField
                      fullWidth
                      size="small"
                      placeholder="Nhập tin nhắn..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                    />
                    <IconButton
                      color="primary"
                      onClick={handleSendMessage}
                      disabled={!newMessage.trim()}
                    >
                      <SendIcon />
                    </IconButton>
                  </Box>
                </Box>
              </>
            ) : (
              <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Box sx={{ textAlign: 'center' }}>
                  <MessageIcon sx={{ fontSize: 64, color: '#ccc', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary">
                    Chọn một cuộc trò chuyện để xem tin nhắn
                  </Typography>
                </Box>
              </Box>
            )}
          </Paper>
        </Box>
      </Box>
    </Box>
  );
}


