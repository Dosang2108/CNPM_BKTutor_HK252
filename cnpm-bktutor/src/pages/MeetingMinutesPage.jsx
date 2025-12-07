import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import NavigationBar from '../components/navigationbar.jsx';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  CircularProgress,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Divider,
  Grid,
  IconButton
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import DescriptionIcon from '@mui/icons-material/Description';

const API_URL = 'http://localhost:8080';

export default function MeetingMinutesPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [minutes, setMinutes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState('');
  const [status, setStatus] = useState('draft');
  const [openDialog, setOpenDialog] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (sessionId) {
      fetchSessionDetail();
      fetchMinutes();
    }
  }, [sessionId]);

  const fetchSessionDetail = async () => {
    try {
      const response = await fetch(`${API_URL}/api/session/${sessionId}`, {
        credentials: 'include'
      });
      const data = await response.json();
      if (data.success) {
        setSession(data.session);
      }
    } catch (error) {
      console.error('Error fetching session:', error);
    }
  };

  const fetchMinutes = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/minutes/${sessionId}`, {
        credentials: 'include'
      });
      const data = await response.json();
      if (data.success) {
        setMinutes(data.minutes);
        setContent(data.minutes.content || '');
        setStatus(data.minutes.status || 'draft');
      }
    } catch (error) {
      console.error('Error fetching minutes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateMinutes = async () => {
    try {
      const response = await fetch(`${API_URL}/api/minutes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          sessionid: sessionId,
          content: content,
          status: status
        })
      });
      const data = await response.json();
      if (data.success) {
        setMessage({ type: 'success', text: 'Biên bản đã được tạo thành công' });
        await fetchMinutes();
        setEditing(false);
      } else {
        setMessage({ type: 'error', text: data.error || 'Không thể tạo biên bản' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Lỗi khi tạo biên bản' });
    }
  };

  const handleUpdateMinutes = async () => {
    if (!minutes) return;
    
    try {
      const response = await fetch(`${API_URL}/api/minutes/${minutes.minutesid}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          content: content,
          status: status
        })
      });
      const data = await response.json();
      if (data.success) {
        setMessage({ type: 'success', text: 'Biên bản đã được cập nhật' });
        await fetchMinutes();
        setEditing(false);
      } else {
        setMessage({ type: 'error', text: data.error || 'Không thể cập nhật biên bản' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Lỗi khi cập nhật biên bản' });
    }
  };

  const handleSave = () => {
    if (minutes) {
      handleUpdateMinutes();
    } else {
      handleCreateMinutes();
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
          <Button
            onClick={() => navigate(-1)}
            sx={{ mb: 2 }}
          >
            ← Quay lại
          </Button>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            Biên bản buổi học
          </Typography>
          {session && (
            <Typography variant="body1" color="text.secondary">
              {session.title} - {new Date(session.timestart).toLocaleDateString('vi-VN')}
            </Typography>
          )}
        </Box>

        {message.text && (
          <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage({ type: '', text: '' })}>
            {message.text}
          </Alert>
        )}

        <Paper sx={{ p: 3 }}>
          {!minutes && !editing ? (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <DescriptionIcon sx={{ fontSize: 64, color: '#ccc', mb: 2 }} />
              <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
                Chưa có biên bản cho buổi học này
              </Typography>
              <Button
                variant="contained"
                onClick={() => setEditing(true)}
                startIcon={<EditIcon />}
              >
                Tạo biên bản
              </Button>
            </Box>
          ) : (
            <>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 600 }}>
                  Nội dung biên bản
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {minutes && (
                    <Chip
                      label={minutes.status === 'published' ? 'Đã công bố' : 'Bản nháp'}
                      color={minutes.status === 'published' ? 'success' : 'default'}
                      size="small"
                    />
                  )}
                  {!editing && (
                    <IconButton onClick={() => setEditing(true)} color="primary">
                      <EditIcon />
                    </IconButton>
                  )}
                </Box>
              </Box>

              {editing ? (
                <Box>
                  <TextField
                    fullWidth
                    multiline
                    rows={15}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Nhập nội dung biên bản buổi học..."
                    sx={{ mb: 2 }}
                  />
                  
                  <Grid container spacing={2} sx={{ mb: 2 }}>
                    <Grid item xs={12} md={6}>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        Trạng thái:
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Button
                          variant={status === 'draft' ? 'contained' : 'outlined'}
                          size="small"
                          onClick={() => setStatus('draft')}
                        >
                          Bản nháp
                        </Button>
                        <Button
                          variant={status === 'published' ? 'contained' : 'outlined'}
                          size="small"
                          color="success"
                          onClick={() => setStatus('published')}
                        >
                          Công bố
                        </Button>
                      </Box>
                    </Grid>
                  </Grid>

                  <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                    <Button
                      variant="outlined"
                      onClick={() => {
                        setEditing(false);
                        if (minutes) {
                          setContent(minutes.content || '');
                          setStatus(minutes.status || 'draft');
                        } else {
                          setContent('');
                          setStatus('draft');
                        }
                      }}
                      startIcon={<CancelIcon />}
                    >
                      Hủy
                    </Button>
                    <Button
                      variant="contained"
                      onClick={handleSave}
                      startIcon={<SaveIcon />}
                    >
                      Lưu
                    </Button>
                  </Box>
                </Box>
              ) : (
                <Box>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 3,
                      bgcolor: '#fafafa',
                      minHeight: 300,
                      whiteSpace: 'pre-wrap'
                    }}
                  >
                    {minutes.content || 'Chưa có nội dung'}
                  </Paper>
                  
                  {minutes && (
                    <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid #eee' }}>
                      <Typography variant="body2" color="text.secondary">
                        Tạo lúc: {new Date(minutes.created_at).toLocaleString('vi-VN')}
                      </Typography>
                      {minutes.updated_at && minutes.updated_at !== minutes.created_at && (
                        <Typography variant="body2" color="text.secondary">
                          Cập nhật lúc: {new Date(minutes.updated_at).toLocaleString('vi-VN')}
                        </Typography>
                      )}
                    </Box>
                  )}
                </Box>
              )}
            </>
          )}
        </Paper>
      </Box>
    </Box>
  );
}


