import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import NavigationBar from '../components/navigationbar.jsx';
import {
  Box,
  Typography,
  Paper,
  Button,
  CircularProgress,
  Grid,
  Card,
  CardContent,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Divider,
  Alert,
  IconButton
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonIcon from '@mui/icons-material/Person';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import RoomIcon from '@mui/icons-material/Room';
import DescriptionIcon from '@mui/icons-material/Description';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { LocalizationProvider, DateTimePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem
} from '@mui/material';

const API_URL = 'http://localhost:8080';

export default function TutorSessionDetailPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rescheduleDialog, setRescheduleDialog] = useState(false);
  const [newStartTime, setNewStartTime] = useState(null);
  const [newEndTime, setNewEndTime] = useState(null);
  const [newRoom, setNewRoom] = useState('');
  const [rooms, setRooms] = useState([]);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchSessionDetail();
    fetchRooms();
  }, [sessionId]);

  const fetchRooms = async () => {
    try {
      const res = await fetch(`${API_URL}/api/rooms`, {
        method: 'GET',
        credentials: 'include'
      });
      const data = await res.json();
      setRooms(data || []);
    } catch (err) {
      console.error('Error fetching rooms:', err);
    }
  };

  const fetchSessionDetail = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/session/${sessionId}`, {
        credentials: 'include'
      });
      const data = await response.json();
      if (data.success) {
        setSession(data.session);
        setNewStartTime(new Date(data.session.timestart));
        setNewEndTime(new Date(data.session.timeend));
        setNewRoom(data.session.room);
      } else {
        setMessage({ type: 'error', text: data.error || 'Không thể tải thông tin buổi học' });
      }
    } catch (error) {
      console.error('Error fetching session:', error);
      setMessage({ type: 'error', text: 'Lỗi khi tải thông tin buổi học' });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReschedule = () => {
    setRescheduleDialog(true);
  };

  const handleCloseReschedule = () => {
    setRescheduleDialog(false);
  };

  const handleReschedule = async () => {
    if (!newStartTime || !newEndTime) return;

    try {
      const startISO = newStartTime.toISOString();
      const endISO = newEndTime.toISOString();

      const res = await fetch(`${API_URL}/api/reschedule-session/${sessionId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          start: startISO,
          end: endISO,
          room: newRoom || undefined
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ type: 'success', text: 'Đã đổi lịch buổi học thành công' });
        await fetchSessionDetail();
        handleCloseReschedule();
      } else {
        setMessage({ type: 'error', text: data.error || 'Không thể đổi lịch buổi học' });
      }
    } catch (err) {
      console.error('Error rescheduling session:', err);
      setMessage({ type: 'error', text: 'Lỗi khi đổi lịch buổi học' });
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa buổi học này?')) return;

    try {
      const res = await fetch(`${API_URL}/api/delete-session/${sessionId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      const data = await res.json();
      if (data.success) {
        navigate('/tutorclass');
      } else {
        setMessage({ type: 'error', text: data.error || 'Không thể xóa buổi học' });
      }
    } catch (err) {
      console.error('Error deleting session:', err);
      setMessage({ type: 'error', text: 'Lỗi khi xóa buổi học' });
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!session) {
    return (
      <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5' }}>
        <NavigationBar />
        <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
          <Alert severity="error">Không tìm thấy buổi học</Alert>
        </Box>
      </Box>
    );
  }

  const startDate = new Date(session.timestart);
  const endDate = new Date(session.timeend);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5' }}>
      <NavigationBar />
      
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <IconButton onClick={() => navigate('/tutorclass')}>
            <ArrowBackIcon />
          </IconButton>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
              {session.title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Chi tiết buổi học
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={handleOpenReschedule}
            >
              Đổi lịch
            </Button>
            <Button
              variant="outlined"
              color="error"
              startIcon={<DeleteIcon />}
              onClick={handleDelete}
            >
              Xóa
            </Button>
          </Box>
        </Box>

        {message.text && (
          <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage({ type: '', text: '' })}>
            {message.text}
          </Alert>
        )}

        <Grid container spacing={3}>
          {/* Session Info */}
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Thông tin buổi học
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <AccessTimeIcon color="action" />
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Thời gian
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {startDate.toLocaleDateString('vi-VN')} {startDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} - {endDate.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <RoomIcon color="action" />
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Phòng học
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {session.room}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <PersonIcon color="action" />
                    <Box>
                      <Typography variant="body2" color="text.secondary">
                        Giảng viên
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500 }}>
                        {session.tutor?.name || 'N/A'}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                      Trạng thái
                    </Typography>
                    <Chip
                      label={session.status === 'upcoming' ? 'Sắp diễn ra' : session.status === 'completed' ? 'Đã hoàn thành' : session.status}
                      color={session.status === 'upcoming' ? 'primary' : session.status === 'completed' ? 'success' : 'default'}
                      size="small"
                    />
                  </Box>
                </Grid>
              </Grid>
            </Paper>

            {/* Materials */}
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Tài liệu
              </Typography>
              {session.materials && session.materials.length > 0 ? (
                <List>
                  {session.materials.map((material, index) => (
                    <React.Fragment key={index}>
                      <ListItem>
                        <ListItemAvatar>
                          <Avatar>
                            <DescriptionIcon />
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={material.filename || material.title}
                          secondary={material.subject || material.category}
                        />
                      </ListItem>
                      {index < session.materials.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Chưa có tài liệu nào
                </Typography>
              )}
            </Paper>
          </Grid>

          {/* Registered Students */}
          <Grid item xs={12} md={4}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                Học sinh đã đăng ký ({session.registered_students?.length || 0})
              </Typography>
              {session.registered_students && session.registered_students.length > 0 ? (
                <List>
                  {session.registered_students.map((student, index) => (
                    <React.Fragment key={student.user_id}>
                      <ListItem>
                        <ListItemAvatar>
                          <Avatar>
                            {student.name.charAt(0)}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={student.name}
                          secondary={student.major || 'N/A'}
                        />
                      </ListItem>
                      {index < session.registered_students.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Chưa có học sinh nào đăng ký
                </Typography>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Box>

      {/* Reschedule Dialog */}
      <Dialog open={rescheduleDialog} onClose={handleCloseReschedule} maxWidth="sm" fullWidth>
        <DialogTitle>Đổi lịch buổi học</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
            <LocalizationProvider dateAdapter={AdapterDateFns}>
              <DateTimePicker
                label="Thời gian bắt đầu"
                value={newStartTime}
                onChange={(newValue) => setNewStartTime(newValue)}
                slotProps={{ textField: { fullWidth: true } }}
              />
              <DateTimePicker
                label="Thời gian kết thúc"
                value={newEndTime}
                onChange={(newValue) => setNewEndTime(newValue)}
                slotProps={{ textField: { fullWidth: true } }}
              />
            </LocalizationProvider>
            <Select
              value={newRoom}
              onChange={(e) => setNewRoom(e.target.value)}
              displayEmpty
              fullWidth
            >
              <MenuItem value="" disabled>Chọn phòng</MenuItem>
              {rooms.map((room) => (
                <MenuItem key={room.room} value={room.room}>
                  {room.room} (Sức chứa: {room.capacity})
                </MenuItem>
              ))}
            </Select>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseReschedule}>Hủy</Button>
          <Button onClick={handleReschedule} variant="contained">
            Lưu thay đổi
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}


