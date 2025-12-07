import React, { useState, useEffect } from 'react';
import Layout from '../layouts/Layout';
import {
  Box, Typography, Card, CardContent, Grid, TextField, Button,
  FormControl, InputLabel, Select, MenuItem, Chip, IconButton,
  Alert, CircularProgress, Avatar
} from '@mui/material';
import { Search, FilterList, Clear, Star, CalendarToday, Person, Room } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function SearchSessionsPage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Filter states
  const [filters, setFilters] = useState({
    date: '',
    tutor: '',
    subject: '',
    room: '',
    status: ''
  });

  const handleSearch = async () => {
    setLoading(true);
    setError('');
    
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
      
      const response = await api.get(`/api/search-sessions?${params.toString()}`);
      setSessions(response.data);
    } catch (err) {
      setError('Không thể tìm kiếm sessions');
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    setFilters({
      date: '',
      tutor: '',
      subject: '',
      room: '',
      status: ''
    });
    setSessions([]);
  };

  const handleSubscribe = async (eventId) => {
    try {
      await api.post(`/api/sessions/${eventId}`);
      handleSearch(); // Refresh
    } catch (err) {
      setError('Không thể đăng ký session');
    }
  };

  const handleUnsubscribe = async (eventId) => {
    try {
      await api.delete(`/api/sessions/${eventId}`);
      handleSearch(); // Refresh
    } catch (err) {
      setError('Không thể hủy đăng ký');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'available': return 'success';
      case 'joined': return 'primary';
      case 'completed': return 'default';
      default: return 'default';
    }
  };

  return (
    <Layout>
      <Box sx={{ maxWidth: 1400, margin: '0 auto', padding: 3 }}>
        <Typography variant="h4" gutterBottom>
          <Search sx={{ mr: 1, verticalAlign: 'middle' }} />
          Tìm kiếm Sessions
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {/* Search Filters */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              <FilterList sx={{ mr: 1, verticalAlign: 'middle' }} />
              Bộ lọc
            </Typography>
            
            <Grid container spacing={2} sx={{ mb: 2 }}>
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  type="date"
                  label="Ngày"
                  value={filters.date}
                  onChange={(e) => setFilters({ ...filters, date: e.target.value })}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Tên Gia sư"
                  value={filters.tutor}
                  onChange={(e) => setFilters({ ...filters, tutor: e.target.value })}
                  placeholder="Nhập tên gia sư..."
                />
              </Grid>
              
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Môn học"
                  value={filters.subject}
                  onChange={(e) => setFilters({ ...filters, subject: e.target.value })}
                  placeholder="Nhập tên môn học..."
                />
              </Grid>
              
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="Phòng"
                  value={filters.room}
                  onChange={(e) => setFilters({ ...filters, room: e.target.value })}
                  placeholder="VD: H1-101"
                />
              </Grid>
              
              <Grid item xs={12} md={4}>
                <FormControl fullWidth>
                  <InputLabel>Trạng thái</InputLabel>
                  <Select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    label="Trạng thái"
                  >
                    <MenuItem value="">Tất cả</MenuItem>
                    <MenuItem value="available">Có thể đăng ký</MenuItem>
                    <MenuItem value="joined">Đã đăng ký</MenuItem>
                    <MenuItem value="completed">Hoàn thành</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>

            <Box display="flex" gap={2}>
              <Button
                variant="contained"
                startIcon={<Search />}
                onClick={handleSearch}
                disabled={loading}
              >
                {loading ? 'Đang tìm...' : 'Tìm kiếm'}
              </Button>
              <Button
                variant="outlined"
                startIcon={<Clear />}
                onClick={handleClearFilters}
              >
                Xóa bộ lọc
              </Button>
            </Box>
          </CardContent>
        </Card>

        {/* Results */}
        {loading ? (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Typography variant="h6" gutterBottom>
              Kết quả: {sessions.length} sessions
            </Typography>
            
            {sessions.length === 0 ? (
              <Alert severity="info">
                {Object.values(filters).some(v => v) 
                  ? 'Không tìm thấy session nào phù hợp' 
                  : 'Nhập điều kiện tìm kiếm và nhấn "Tìm kiếm"'}
              </Alert>
            ) : (
              <Grid container spacing={2}>
                {sessions.map((session) => (
                  <Grid item xs={12} md={6} lg={4} key={session.id}>
                    <Card sx={{ 
                      height: '100%',
                      '&:hover': { boxShadow: 6, transform: 'translateY(-4px)' },
                      transition: 'all 0.3s'
                    }}>
                      <CardContent>
                        <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
                          <Typography variant="h6" component="div">
                            {session.title}
                          </Typography>
                          <Chip
                            label={session.status}
                            color={getStatusColor(session.status)}
                            size="small"
                          />
                        </Box>

                        <Box display="flex" alignItems="center" gap={1} mb={1}>
                          <CalendarToday fontSize="small" color="action" />
                          <Typography variant="body2" color="text.secondary">
                            {session.date} • {session.timestart} - {session.timeend}
                          </Typography>
                        </Box>

                        <Box display="flex" alignItems="center" gap={1} mb={1}>
                          <Room fontSize="small" color="action" />
                          <Typography variant="body2" color="text.secondary">
                            {session.room} • {session.num_joined}/{session.capacity}
                          </Typography>
                        </Box>

                        <Box display="flex" alignItems="center" gap={1} mb={2}>
                          <Person fontSize="small" color="action" />
                          <Typography variant="body2" color="text.secondary">
                            {session.tutorname}
                          </Typography>
                          <IconButton
                            size="small"
                            onClick={() => navigate(`/rating/${session.tutorid}`)}
                          >
                            <Star fontSize="small" />
                          </IconButton>
                        </Box>

                        {session.major && (
                          <Chip
                            label={session.major}
                            size="small"
                            sx={{ mb: 2 }}
                          />
                        )}

                        {session.status === 'available' && (
                          <Button
                            fullWidth
                            variant="contained"
                            onClick={() => handleSubscribe(session.id)}
                          >
                            Đăng ký
                          </Button>
                        )}
                        
                        {session.status === 'joined' && (
                          <Button
                            fullWidth
                            variant="outlined"
                            color="error"
                            onClick={() => handleUnsubscribe(session.id)}
                          >
                            Hủy đăng ký
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </>
        )}
      </Box>
    </Layout>
  );
}
