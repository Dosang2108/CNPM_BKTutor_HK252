import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import NavigationBar from '../components/navigationbar.jsx';
import {
  Box,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Card,
  CardContent,
  Grid,
  IconButton,
  Menu,
  Chip,
  Divider,
  CircularProgress,
  Paper
} from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import SearchIcon from '@mui/icons-material/Search';
const API_URL = 'http://localhost:8080';

// Generate random pattern colors for thumbnails
const getThumbnailColor = (index) => {
  const colors = [
    { bg: '#E3F2FD', pattern: '#1976D2' }, // Light blue
    { bg: '#FCE4EC', pattern: '#C2185B' }, // Pink
    { bg: '#F3E5F5', pattern: '#7B1FA2' }, // Purple
    { bg: '#E0F2F1', pattern: '#00796B' }, // Teal
    { bg: '#FFF3E0', pattern: '#F57C00' }, // Orange
    { bg: '#E8EAF6', pattern: '#3F51B5' }, // Indigo
    { bg: '#F1F8E9', pattern: '#689F38' }, // Light green
    { bg: '#FBE9E7', pattern: '#D84315' }, // Deep orange
  ];
  return colors[index % colors.length];
};

// Format date to get semester
const getSemester = (dateString) => {
  if (!dateString) return 'Chưa xác định';
  try {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    
    // Học kỳ 1: Tháng 9-12, Học kỳ 2: Tháng 1-4, Học kỳ 3: Tháng 5-8
    let semester = 1;
    if (month >= 1 && month <= 4) {
      semester = 2;
    } else if (month >= 5 && month <= 8) {
      semester = 3;
    }
    
    return `Học kỳ ${semester}/${year}-${year + 1}`;
  } catch (e) {
    return 'Chưa xác định';
  }
};

export default function MyRegisteredCoursesPage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [filteredSessions, setFilteredSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('short_name');
  const [summaryFilter, setSummaryFilter] = useState('all');
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);

  useEffect(() => {
    fetchRegisteredSessions();
  }, []);

  useEffect(() => {
    filterAndSortSessions();
  }, [sessions, searchTerm, sortBy, summaryFilter]);

  const fetchRegisteredSessions = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/sessions`, {
        credentials: 'include'
      });
      const data = await response.json();
      
      // Filter only joined sessions
      const joinedSessions = data.filter(session => session.status === 'joined');
      setSessions(joinedSessions);
    } catch (error) {
      console.error('Error fetching sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortSessions = () => {
    let filtered = [...sessions];

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(session =>
        session.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        session.tutorname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        session.major?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by summary (all, upcoming, completed)
    if (summaryFilter === 'upcoming') {
      filtered = filtered.filter(s => {
        const date = new Date(s.timestart);
        return date > new Date();
      });
    } else if (summaryFilter === 'completed') {
      filtered = filtered.filter(s => s.status === 'completed');
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'short_name':
          return (a.title || '').localeCompare(b.title || '');
        case 'date':
          return new Date(a.timestart) - new Date(b.timestart);
        case 'tutor':
          return (a.tutorname || '').localeCompare(b.tutorname || '');
        default:
          return 0;
      }
    });

    setFilteredSessions(filtered);
  };

  // Group sessions by semester
  const groupedSessions = useMemo(() => {
    const groups = {};
    filteredSessions.forEach(session => {
      const semester = getSemester(session.timestart);
      if (!groups[semester]) {
        groups[semester] = [];
      }
      groups[semester].push(session);
    });
    return groups;
  }, [filteredSessions]);

  const handleMenuOpen = (event, session) => {
    setAnchorEl(event.currentTarget);
    setSelectedSession(session);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedSession(null);
  };

  const handleUnsubscribe = async () => {
    if (!selectedSession) return;
    
    try {
      const response = await fetch(`${API_URL}/api/sessions/${selectedSession.id}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      
      if (response.ok) {
        await fetchRegisteredSessions();
        handleMenuClose();
      }
    } catch (error) {
      console.error('Error unsubscribing:', error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (e) {
      return dateString;
    }
  };

  const formatTime = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return '';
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
      
      {/* Header */}
      <Box sx={{ bgcolor: '#1976D2', color: 'white', py: 2 }}>
        <Box sx={{ maxWidth: 1400, mx: 'auto', px: 3 }}>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>
            Các khóa học của tôi
          </Typography>
        </Box>
      </Box>

      {/* Filter Bar */}
      <Paper sx={{ maxWidth: 1400, mx: 'auto', mt: 2, mb: 2, px: 3, py: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Tất cả</InputLabel>
              <Select
                value={summaryFilter}
                onChange={(e) => setSummaryFilter(e.target.value)}
                label="Tất cả"
              >
                <MenuItem value="all">Tất cả</MenuItem>
                <MenuItem value="upcoming">Sắp tới</MenuItem>
                <MenuItem value="completed">Đã hoàn thành</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={4}>
            <TextField
              fullWidth
              size="small"
              placeholder="Tìm kiếm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <SearchIcon sx={{ mr: 1, color: 'text.secondary' }} />
              }}
            />
          </Grid>
          
          <Grid item xs={12} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>Sắp xếp</InputLabel>
              <Select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                label="Sắp xếp"
              >
                <MenuItem value="short_name">Tên khóa học</MenuItem>
                <MenuItem value="date">Ngày</MenuItem>
                <MenuItem value="tutor">Giảng viên</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} md={3}>
            <FormControl fullWidth size="small">
              <InputLabel>Tóm tắt</InputLabel>
              <Select
                value="summary"
                label="Tóm tắt"
                disabled
              >
                <MenuItem value="summary">Tóm tắt</MenuItem>
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      {/* Content */}
      <Box sx={{ maxWidth: 1400, mx: 'auto', px: 3, pb: 4 }}>
        {Object.keys(groupedSessions).length === 0 ? (
          <Paper sx={{ p: 4, textAlign: 'center' }}>
            <Typography variant="h6" color="text.secondary">
              Bạn chưa đăng ký khóa học nào
            </Typography>
          </Paper>
        ) : (
          Object.entries(groupedSessions).map(([semester, semesterSessions]) => (
            <Box key={semester} sx={{ mb: 4 }}>
              <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: '#1976D2' }}>
                {semester}
              </Typography>
              
              {semesterSessions.map((session, index) => {
                const colors = getThumbnailColor(index);
                return (
                  <Card
                    key={session.id}
                    sx={{
                      mb: 2,
                      display: 'flex',
                      alignItems: 'center',
                      p: 2,
                      cursor: 'pointer',
                      '&:hover': { boxShadow: 3 }
                    }}
                    onClick={() => navigate(`/coursedetail/${session.id}`)}
                  >
                    {/* Thumbnail */}
                    <Box
                      sx={{
                        width: 80,
                        height: 80,
                        bgcolor: colors.bg,
                        borderRadius: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mr: 2,
                        flexShrink: 0,
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      <Box
                        sx={{
                          width: '100%',
                          height: '100%',
                          backgroundImage: `radial-gradient(circle, ${colors.pattern} 2px, transparent 2px)`,
                          backgroundSize: '12px 12px',
                          opacity: 0.3
                        }}
                      />
                    </Box>
                    
                    <Divider orientation="vertical" flexItem sx={{ mx: 2 }} />
                    
                    {/* Course Info */}
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                        {session.id}
                      </Typography>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 0.5 }}>
                        {session.title || 'Khóa học không có tiêu đề'}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                        {session.tutorname && `${session.tutorname} - `}
                        {session.major && `(${session.major})`}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, mt: 1, flexWrap: 'wrap' }}>
                        {session.room && (
                          <Chip label={`Phòng: ${session.room}`} size="small" />
                        )}
                        {session.timestart && (
                          <Chip 
                            label={`${formatDate(session.timestart)} ${formatTime(session.timestart)}`} 
                            size="small" 
                          />
                        )}
                        {session.session_type && (
                          <Chip 
                            label={session.session_type === 'online' ? 'Trực tuyến' : 
                                   session.session_type === 'hybrid' ? 'Kết hợp' : 'Trực tiếp'} 
                            size="small" 
                            color="primary"
                          />
                        )}
                      </Box>
                    </Box>
                    
                    {/* Menu */}
                    <IconButton
                      onClick={(e) => handleMenuOpen(e, session)}
                      sx={{ ml: 'auto' }}
                    >
                      <MoreVertIcon />
                    </IconButton>
                  </Card>
                );
              })}
            </Box>
          ))
        )}
      </Box>

      {/* Context Menu */}
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleUnsubscribe}>
          Hủy đăng ký
        </MenuItem>
        <MenuItem onClick={handleMenuClose}>
          Xem chi tiết
        </MenuItem>
      </Menu>
    </Box>
  );
}

