import React, { useState, useEffect } from 'react';
import Layout from '../layouts/Layout';
import {
  Box, Typography, Card, CardContent, Grid, TextField, Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  Alert, CircularProgress
} from '@mui/material';
import { Edit, Delete, Add, MeetingRoom } from '@mui/icons-material';
import api from '../services/api';

export default function ManageRoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openDialog, setOpenDialog] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentRoom, setCurrentRoom] = useState({ room: '', capacity: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/rooms');
      setRooms(response.data);
    } catch (err) {
      setError('Không thể tải danh sách phòng');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (room = null) => {
    if (room) {
      setCurrentRoom(room);
      setEditMode(true);
    } else {
      setCurrentRoom({ room: '', capacity: '' });
      setEditMode(false);
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setCurrentRoom({ room: '', capacity: '' });
    setError('');
  };

  const handleSaveRoom = async () => {
    setError('');
    setSuccess('');

    if (!currentRoom.room || !currentRoom.capacity) {
      setError('Vui lòng điền đầy đủ thông tin');
      return;
    }

    try {
      if (editMode) {
        await api.put(`/api/rooms/${currentRoom.room}`, {
          capacity: currentRoom.capacity
        });
        setSuccess('Cập nhật phòng thành công');
      } else {
        await api.post('/api/rooms', currentRoom);
        setSuccess('Thêm phòng thành công');
      }
      fetchRooms();
      handleCloseDialog();
    } catch (err) {
      setError(err.response?.data?.error || 'Có lỗi xảy ra');
    }
  };

  const handleDeleteRoom = async (roomName) => {
    if (!window.confirm(`Bạn có chắc muốn xóa phòng ${roomName}?`)) return;

    try {
      await api.delete(`/api/rooms/${roomName}`);
      setSuccess('Xóa phòng thành công');
      fetchRooms();
    } catch (err) {
      setError(err.response?.data?.error || 'Không thể xóa phòng');
    }
  };

  if (loading) {
    return (
      <Layout>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="60vh">
          <CircularProgress />
        </Box>
      </Layout>
    );
  }

  return (
    <Layout>
      <Box sx={{ maxWidth: 1200, margin: '0 auto', padding: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4">
            <MeetingRoom sx={{ mr: 1, verticalAlign: 'middle' }} />
            Quản lý Phòng học
          </Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenDialog()}
          >
            Thêm Phòng
          </Button>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <Card>
          <CardContent>
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell><strong>Tên Phòng</strong></TableCell>
                    <TableCell><strong>Sức chứa</strong></TableCell>
                    <TableCell align="right"><strong>Thao tác</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rooms.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} align="center">
                        Chưa có phòng nào
                      </TableCell>
                    </TableRow>
                  ) : (
                    rooms.map((room) => (
                      <TableRow key={room.room}>
                        <TableCell>{room.room}</TableCell>
                        <TableCell>{room.capacity} người</TableCell>
                        <TableCell align="right">
                          <IconButton
                            color="primary"
                            onClick={() => handleOpenDialog(room)}
                          >
                            <Edit />
                          </IconButton>
                          <IconButton
                            color="error"
                            onClick={() => handleDeleteRoom(room.room)}
                          >
                            <Delete />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </CardContent>
        </Card>

        {/* Add/Edit Dialog */}
        <Dialog open={openDialog} onClose={handleCloseDialog}>
          <DialogTitle>
            {editMode ? 'Chỉnh sửa Phòng' : 'Thêm Phòng mới'}
          </DialogTitle>
          <DialogContent>
            <TextField
              fullWidth
              label="Tên Phòng"
              value={currentRoom.room}
              onChange={(e) => setCurrentRoom({ ...currentRoom, room: e.target.value })}
              disabled={editMode}
              sx={{ mt: 2, mb: 2 }}
            />
            <TextField
              fullWidth
              label="Sức chứa"
              type="number"
              value={currentRoom.capacity}
              onChange={(e) => setCurrentRoom({ ...currentRoom, capacity: e.target.value })}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Hủy</Button>
            <Button onClick={handleSaveRoom} variant="contained">
              {editMode ? 'Cập nhật' : 'Thêm'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Layout>
  );
}
