import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import NavigationBar from '../components/navigationbar.jsx';
import {
  Box,
  Typography,
  Paper,
  Button,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Grid,
  Card,
  CardContent,
  IconButton,
  Alert,
  Chip
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import AccessTimeIcon from '@mui/icons-material/AccessTime';

const API_URL = 'http://localhost:8080';

const DAYS_OF_WEEK = [
  { value: 0, label: 'Thứ 2' },
  { value: 1, label: 'Thứ 3' },
  { value: 2, label: 'Thứ 4' },
  { value: 3, label: 'Thứ 5' },
  { value: 4, label: 'Thứ 6' },
  { value: 5, label: 'Thứ 7' },
  { value: 6, label: 'Chủ nhật' }
];

export default function TutorAvailabilityPage() {
  const navigate = useNavigate();
  const [availability, setAvailability] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    day_of_week: '',
    start_time: '',
    end_time: '',
    is_available: 'true'
  });
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchAvailability();
  }, []);

  const fetchAvailability = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/availability`, {
        credentials: 'include'
      });
      const data = await response.json();
      if (data.success) {
        setAvailability(data.availability || []);
      }
    } catch (error) {
      console.error('Error fetching availability:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (item = null) => {
    if (item) {
      setEditingId(item.availabilityid);
      setFormData({
        day_of_week: item.day_of_week,
        start_time: item.start_time,
        end_time: item.end_time,
        is_available: item.is_available || 'true'
      });
    } else {
      setEditingId(null);
      setFormData({
        day_of_week: '',
        start_time: '',
        end_time: '',
        is_available: 'true'
      });
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingId(null);
    setFormData({
      day_of_week: '',
      start_time: '',
      end_time: '',
      is_available: 'true'
    });
  };

  const handleSubmit = async () => {
    try {
      // If editing, delete the old availability first
      if (editingId) {
        const deleteResponse = await fetch(`${API_URL}/api/availability/${editingId}`, {
          method: 'DELETE',
          credentials: 'include'
        });
        const deleteData = await deleteResponse.json();
        if (!deleteData.success) {
          setMessage({ type: 'error', text: 'Không thể xóa lịch rảnh cũ' });
          return;
        }
      }

      // Create new availability
      const response = await fetch(`${API_URL}/api/availability`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (data.success) {
        setMessage({ type: 'success', text: editingId ? 'Lịch rảnh đã được cập nhật' : 'Lịch rảnh đã được thêm' });
        await fetchAvailability();
        handleCloseDialog();
      } else {
        setMessage({ type: 'error', text: data.error || 'Không thể lưu lịch rảnh' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Lỗi khi lưu lịch rảnh' });
    }
  };

  const handleDelete = async (availabilityId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa lịch rảnh này?')) return;

    try {
      const response = await fetch(`${API_URL}/api/availability/${availabilityId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      const data = await response.json();
      if (data.success) {
        setMessage({ type: 'success', text: 'Đã xóa lịch rảnh' });
        await fetchAvailability();
      } else {
        setMessage({ type: 'error', text: data.error || 'Không thể xóa lịch rảnh' });
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Lỗi khi xóa lịch rảnh' });
    }
  };

  const getDayLabel = (dayValue) => {
    const day = DAYS_OF_WEEK.find(d => d.value.toString() === dayValue.toString());
    return day ? day.label : `Ngày ${dayValue}`;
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
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box>
            <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
              Quản lý lịch rảnh
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Thiết lập các khung giờ bạn có thể dạy học
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => handleOpenDialog()}
          >
            Thêm lịch rảnh
          </Button>
        </Box>

        {message.text && (
          <Alert severity={message.type} sx={{ mb: 2 }} onClose={() => setMessage({ type: '', text: '' })}>
            {message.text}
          </Alert>
        )}

        {/* Availability List */}
        {availability.length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <AccessTimeIcon sx={{ fontSize: 64, color: '#ccc', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
              Chưa có lịch rảnh nào được thiết lập
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
            >
              Thêm lịch rảnh đầu tiên
            </Button>
          </Paper>
        ) : (
          <Grid container spacing={2}>
            {availability.map((item) => (
              <Grid item xs={12} md={6} key={item.availabilityid}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 2 }}>
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                          {getDayLabel(item.day_of_week)}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <AccessTimeIcon fontSize="small" color="action" />
                          <Typography variant="body1">
                            {item.start_time} - {item.end_time}
                          </Typography>
                        </Box>
                        <Chip
                          label={item.is_available === 'true' ? 'Có sẵn' : 'Không có sẵn'}
                          color={item.is_available === 'true' ? 'success' : 'default'}
                          size="small"
                        />
                      </Box>
                      <Box>
                        <IconButton
                          size="small"
                          onClick={() => handleOpenDialog(item)}
                          color="primary"
                        >
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleDelete(item.availabilityid)}
                          color="error"
                        >
                          <DeleteIcon />
                        </IconButton>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* Add/Edit Dialog */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle>
            {editingId ? 'Chỉnh sửa lịch rảnh' : 'Thêm lịch rảnh mới'}
          </DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
              <FormControl fullWidth>
                <InputLabel>Ngày trong tuần</InputLabel>
                <Select
                  value={formData.day_of_week}
                  onChange={(e) => setFormData({ ...formData, day_of_week: e.target.value })}
                  label="Ngày trong tuần"
                >
                  {DAYS_OF_WEEK.map((day) => (
                    <MenuItem key={day.value} value={day.value}>
                      {day.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Giờ bắt đầu"
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
                <Grid item xs={6}>
                  <TextField
                    fullWidth
                    label="Giờ kết thúc"
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
              </Grid>

              <FormControl fullWidth>
                <InputLabel>Trạng thái</InputLabel>
                <Select
                  value={formData.is_available}
                  onChange={(e) => setFormData({ ...formData, is_available: e.target.value })}
                  label="Trạng thái"
                >
                  <MenuItem value="true">Có sẵn</MenuItem>
                  <MenuItem value="false">Không có sẵn</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Hủy</Button>
            <Button onClick={handleSubmit} variant="contained">
              {editingId ? 'Cập nhật' : 'Thêm'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Box>
  );
}


