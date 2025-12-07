import React, { useState, useEffect } from 'react';
import Layout from '../layouts/Layout';
import {
  Box, Typography, Card, CardContent, Grid, CircularProgress,
  Alert, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Paper, Chip
} from '@mui/material';
import {
  Assessment, People, Event, School, TrendingUp, Room
} from '@mui/icons-material';
import api from '../services/api';

export default function StatisticsPage() {
  const [stats, setStats] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchStatistics();
    fetchAttendance();
  }, []);

  const fetchStatistics = async () => {
    try {
      const response = await api.get('/api/statistics');
      setStats(response.data);
    } catch (err) {
      setError('Không thể tải thống kê');
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendance = async () => {
    try {
      const response = await api.get('/api/statistics/attendance');
      setAttendance(response.data);
    } catch (err) {
      console.error('Error fetching attendance:', err);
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
      <Box sx={{ maxWidth: 1400, margin: '0 auto', padding: 3 }}>
        <Typography variant="h4" gutterBottom>
          <Assessment sx={{ mr: 1, verticalAlign: 'middle' }} />
          Báo cáo & Thống kê
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {stats && (
          <>
            {/* Summary Cards */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between">
                      <Box>
                        <Typography variant="h4">{stats.total_sessions}</Typography>
                        <Typography variant="body2">Tổng Sessions</Typography>
                      </Box>
                      <Event sx={{ fontSize: 48, opacity: 0.8 }} />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white' }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between">
                      <Box>
                        <Typography variant="h4">{stats.upcoming_sessions}</Typography>
                        <Typography variant="body2">Sắp diễn ra</Typography>
                      </Box>
                      <TrendingUp sx={{ fontSize: 48, opacity: 0.8 }} />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white' }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between">
                      <Box>
                        <Typography variant="h4">{stats.total_registrations}</Typography>
                        <Typography variant="body2">Đăng ký</Typography>
                      </Box>
                      <People sx={{ fontSize: 48, opacity: 0.8 }} />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} sm={6} md={3}>
                <Card sx={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', color: 'white' }}>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between">
                      <Box>
                        <Typography variant="h4">{stats.total_rooms}</Typography>
                        <Typography variant="body2">Phòng học</Typography>
                      </Box>
                      <Room sx={{ fontSize: 48, opacity: 0.8 }} />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {/* Popular Rooms */}
            <Card sx={{ mb: 4 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Phòng học phổ biến
                </Typography>
                <Grid container spacing={2}>
                  {stats.popular_rooms.map((room, index) => (
                    <Grid item xs={12} sm={6} md={4} key={room.room}>
                      <Box
                        sx={{
                          p: 2,
                          border: '1px solid #e0e0e0',
                          borderRadius: 2,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <Typography variant="h6">#{index + 1} {room.room}</Typography>
                        <Chip label={`${room.count} sessions`} color="primary" />
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </CardContent>
            </Card>

            {/* Attendance Table */}
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Chi tiết tham dự các sessions
                </Typography>
                <TableContainer component={Paper}>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell><strong>Tiêu đề</strong></TableCell>
                        <TableCell><strong>Ngày</strong></TableCell>
                        <TableCell><strong>Phòng</strong></TableCell>
                        <TableCell align="center"><strong>Đã đăng ký</strong></TableCell>
                        <TableCell><strong>Trạng thái</strong></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {attendance.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} align="center">
                            Chưa có dữ liệu
                          </TableCell>
                        </TableRow>
                      ) : (
                        attendance.map((item) => (
                          <TableRow key={item.eventid}>
                            <TableCell>{item.title}</TableCell>
                            <TableCell>{item.date}</TableCell>
                            <TableCell>{item.room}</TableCell>
                            <TableCell align="center">
                              <Chip
                                label={item.registered}
                                color={item.registered > 0 ? 'success' : 'default'}
                                size="small"
                              />
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={item.status}
                                color={item.status === 'upcoming' ? 'primary' : 'default'}
                                size="small"
                              />
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          </>
        )}
      </Box>
    </Layout>
  );
}
