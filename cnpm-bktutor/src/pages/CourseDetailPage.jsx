import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  Collapse,
  Paper,
  Tabs,
  Tab,
  Divider,
  Link,
  Chip,
  CircularProgress,
  IconButton,
  ListItemSecondaryAction
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import DescriptionIcon from '@mui/icons-material/Description';
import LinkIcon from '@mui/icons-material/Link';
import AssessmentIcon from '@mui/icons-material/Assessment';
import PeopleIcon from '@mui/icons-material/People';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import VideoLibraryIcon from '@mui/icons-material/VideoLibrary';
import AssignmentIcon from '@mui/icons-material/Assignment';
import AnnouncementIcon from '@mui/icons-material/Announcement';
import QuizIcon from '@mui/icons-material/Quiz';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import NavigationBar from '../components/navigationbar.jsx';
const API_URL = 'http://localhost:8080';

const DRAWER_WIDTH = 280;

export default function CourseDetailPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedSections, setExpandedSections] = useState({
    general: true,
    materials: false
  });

  useEffect(() => {
    fetchSessionDetail();
  }, [sessionId]);

  const fetchSessionDetail = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/api/session/${sessionId}`, {
        credentials: 'include'
      });
      const data = await response.json();
      if (data.success) {
        setSession(data.session);
      }
    } catch (error) {
      console.error('Error fetching session detail:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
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

  const getDayOfWeek = (dateString) => {
    if (!dateString) return '';
    const days = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
    try {
      const date = new Date(dateString);
      return days[date.getDay()];
    } catch (e) {
      return '';
    }
  };

  const handleDownloadMaterial = async (materialId, filename) => {
    try {
      const response = await fetch(`${API_URL}/api/materials/download/${materialId}`, {
        credentials: 'include',
        method: 'GET'
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        alert(`Lỗi khi tải tài liệu: ${errorData.error || response.statusText}`);
        return;
      }
      
      // Check if response is actually a file (blob) or JSON error
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const errorData = await response.json();
        alert(`Lỗi: ${errorData.error || 'Không thể tải tài liệu'}`);
        return;
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename || 'download';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading material:', error);
      alert(`Lỗi khi tải tài liệu: ${error.message}`);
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
      <Box sx={{ p: 4 }}>
        <Typography variant="h6">Không tìm thấy khóa học</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#f5f5f5' }}>
      <NavigationBar />
      
      {/* Sidebar */}
      <Drawer
        variant="persistent"
        open={sidebarOpen}
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            bgcolor: '#263238',
            color: 'white',
            pt: 8
          },
        }}
      >
        <Box sx={{ p: 2 }}>
          <IconButton
            onClick={() => setSidebarOpen(false)}
            sx={{ color: 'white', mb: 2 }}
          >
            <ArrowBackIcon />
          </IconButton>
          
          <List>
            <ListItem disablePadding>
              <ListItemButton onClick={() => toggleSection('general')}>
                <ListItemText primary="Chung" />
                {expandedSections.general ? <ExpandLessIcon /> : <ExpandMoreIcon />}
              </ListItemButton>
            </ListItem>
            
            {expandedSections.general && (
              <>
                <ListItem disablePadding sx={{ pl: 4 }}>
                  <ListItemButton>
                    <ListItemText primary={session.title} />
                  </ListItemButton>
                </ListItem>
                {session.materials && session.materials.length > 0 && (
                  <ListItem disablePadding sx={{ pl: 4 }}>
                    <ListItemButton>
                      <ListItemIcon sx={{ color: 'white', minWidth: 36 }}>
                        <DescriptionIcon fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary="Tài liệu học tập" />
                    </ListItemButton>
                  </ListItem>
                )}
                <ListItem disablePadding sx={{ pl: 4 }}>
                  <ListItemButton>
                    <ListItemIcon sx={{ color: 'white', minWidth: 36 }}>
                      <DescriptionIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="Kế hoạch giảng dạy" />
                  </ListItemButton>
                </ListItem>
                {session.registered_students && session.registered_students.length > 0 && (
                  <ListItem disablePadding sx={{ pl: 4 }}>
                    <ListItemButton>
                      <ListItemIcon sx={{ color: 'white', minWidth: 36 }}>
                        <PeopleIcon fontSize="small" />
                      </ListItemIcon>
                      <ListItemText primary={`Danh sách sinh viên (${session.registered_students.length})`} />
                    </ListItemButton>
                  </ListItem>
                )}
                <ListItem disablePadding sx={{ pl: 4 }}>
                  <ListItemButton>
                    <ListItemIcon sx={{ color: 'white', minWidth: 36 }}>
                      <AssessmentIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary="Khảo sát học phần" />
                  </ListItemButton>
                </ListItem>
              </>
            )}
          </List>
        </Box>
      </Drawer>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          width: { sm: `calc(100% - ${sidebarOpen ? DRAWER_WIDTH : 0}px)` },
          transition: 'width 0.3s'
        }}
      >
        {/* Header */}
        <Box sx={{ bgcolor: '#1976D2', color: 'white', py: 3, px: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>
            {session.title}
          </Typography>
          <Typography variant="body2" sx={{ opacity: 0.9 }}>
            {session.tutor.name} - {session.tutor.major}
          </Typography>
        </Box>

        {/* Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'white', px: 4 }}>
          <Tabs value={activeTab} onChange={handleTabChange}>
            <Tab label="Khoa học" />
            <Tab label="Điểm số" />
            <Tab label="Năng lực" />
          </Tabs>
        </Box>

        {/* Content */}
        <Box sx={{ p: 4 }}>
          {activeTab === 0 && (
            <Paper sx={{ p: 3 }}>
              {/* General Section */}
              <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>
                    Chung
                  </Typography>
                  <Link
                    component="button"
                    onClick={() => {
                      const allExpanded = Object.values(expandedSections).every(v => v);
                      setExpandedSections({
                        general: !allExpanded,
                        materials: !allExpanded
                      });
                    }}
                    sx={{ fontSize: '0.875rem' }}
                  >
                    {Object.values(expandedSections).every(v => v) ? 'Thu gọn toàn bộ' : 'Mở rộng toàn bộ'}
                  </Link>
                </Box>

                <Collapse in={expandedSections.general}>
                  <Box sx={{ pl: 2 }}>
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Môn học:</strong> {session.title}
                    </Typography>
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Giảng viên:</strong> {session.tutor.name}
                    </Typography>
                    <Typography variant="body1" sx={{ mb: 1 }}>
                      <strong>Email:</strong> {session.tutor.email}
                    </Typography>
                    
                    <Typography variant="body1" sx={{ mb: 1, mt: 2 }}>
                      <strong>Thời khóa biểu:</strong>
                    </Typography>
                    <Box component="ul" sx={{ pl: 3, mb: 2 }}>
                      <li>
                        {getDayOfWeek(session.timestart)} - {formatTime(session.timestart)} đến {formatTime(session.timeend)} - Phòng {session.room}
                      </li>
                      <li>
                        Ngày: {formatDate(session.timestart)}
                      </li>
                      {session.session_type && (
                        <li>
                          Hình thức: {session.session_type === 'online' ? 'Trực tuyến' : 
                                      session.session_type === 'hybrid' ? 'Kết hợp' : 'Trực tiếp'}
                        </li>
                      )}
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    {/* Course Items List */}
                      <Box sx={{ mt: 2 }}>
                      {/* Video Materials */}
                      {session.materials && session.materials.some(m => 
                        m.type === 'library' && (m.category === 'Lecture' || m.file_type === 'video' || m.title?.toLowerCase().includes('video'))
                      ) && (
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            py: 1.5,
                            px: 1,
                            cursor: 'pointer',
                            '&:hover': { bgcolor: '#f5f5f5', borderRadius: 1 }
                          }}
                          onClick={() => {
                            const videoMaterial = session.materials.find(m => 
                              m.type === 'library' && (m.category === 'Lecture' || m.file_type === 'video' || m.title?.toLowerCase().includes('video'))
                            );
                            if (videoMaterial?.file_url) {
                              window.open(videoMaterial.file_url, '_blank');
                            }
                          }}
                        >
                          <LinkIcon sx={{ mr: 1.5, color: '#1976D2', fontSize: 20 }} />
                          <Typography variant="body2" sx={{ flexGrow: 1 }}>
                            {session.title}_Video
                          </Typography>
                        </Box>
                      )}

                      {/* Assignment/Question */}
                      {session.materials && session.materials.some(m => 
                        m.category === 'Exercise' || m.title?.toLowerCase().includes('question') || m.title?.toLowerCase().includes('assignment')
                      ) && (
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            py: 1.5,
                            px: 1,
                            cursor: 'pointer',
                            '&:hover': { bgcolor: '#f5f5f5', borderRadius: 1 }
                          }}
                          onClick={() => {
                            const assignmentMaterial = session.materials.find(m => 
                              m.category === 'Exercise' || m.title?.toLowerCase().includes('question') || m.title?.toLowerCase().includes('assignment')
                            );
                            if (assignmentMaterial?.file_url) {
                              window.open(assignmentMaterial.file_url, '_blank');
                            } else if (assignmentMaterial?.materialid) {
                              handleDownloadMaterial(assignmentMaterial.materialid, assignmentMaterial.filename);
                            }
                          }}
                        >
                          <LinkIcon sx={{ mr: 1.5, color: '#1976D2', fontSize: 20 }} />
                          <Typography variant="body2" sx={{ flexGrow: 1 }}>
                            Question Ch1-2 (Blended learning) {getDayOfWeek(session.timestart)} ngày {new Date(session.timestart).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                        </Typography>
                        </Box>
                      )}

                      {/* PDF Documents */}
                      {session.materials && session.materials.filter(m => 
                        m.file_type === 'pdf' || m.filename?.toLowerCase().endsWith('.pdf') || 
                        (m.type === 'library' && m.file_type === 'pdf')
                      ).map((material, index) => (
                            <Box
                              key={material.materialid || index}
                              sx={{
                                display: 'flex',
                                alignItems: 'center',
                            py: 1.5,
                            px: 1,
                                cursor: 'pointer',
                                '&:hover': { bgcolor: '#f5f5f5', borderRadius: 1 }
                              }}
                              onClick={() => {
                            if (material.file_url) {
                                  window.open(material.file_url, '_blank');
                            } else if (material.materialid) {
                                  handleDownloadMaterial(material.materialid, material.filename);
                                }
                              }}
                            >
                          <PictureAsPdfIcon sx={{ mr: 1.5, color: '#d32f2f', fontSize: 20 }} />
                              <Typography variant="body2" sx={{ flexGrow: 1 }}>
                            {material.filename || material.title || 'Tài liệu PDF'}
                              </Typography>
                            </Box>
                      ))}

                      {/* Announcement */}
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          py: 1.5,
                          px: 1,
                          cursor: 'pointer',
                          '&:hover': { bgcolor: '#f5f5f5', borderRadius: 1 }
                        }}
                      >
                        <AnnouncementIcon sx={{ mr: 1.5, color: '#1976D2', fontSize: 20 }} />
                        <Typography variant="body2" sx={{ flexGrow: 1 }}>
                          Thông báo chung
                        </Typography>
                      </Box>

                      {/* Student Satisfaction Survey */}
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          py: 1.5,
                          px: 1,
                          cursor: 'pointer',
                          '&:hover': { bgcolor: '#f5f5f5', borderRadius: 1 }
                        }}
                        onClick={() => {
                          // Open survey in new window or navigate to survey page
                          const surveyUrl = `/survey/${sessionId}`;
                          window.open(surveyUrl, '_blank');
                        }}
                      >
                        <QuizIcon sx={{ mr: 1.5, color: '#1976D2', fontSize: 20 }} />
                        <Typography variant="body2" sx={{ flexGrow: 1 }}>
                          [251]_KHẢO SÁT HỌC PHẦN/ STUDENT SATISFACTION SURVEY ON COURSE {session.title}
                        </Typography>
                    </Box>

                      {/* Final Exam Review Guide */}
                        <Box
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                          py: 1.5,
                          px: 1,
                            cursor: 'pointer',
                            '&:hover': { bgcolor: '#f5f5f5', borderRadius: 1 }
                          }}
                        >
                        <DescriptionIcon sx={{ mr: 1.5, color: '#1976D2', fontSize: 20 }} />
                        <Typography variant="body2" sx={{ flexGrow: 1 }}>
                          Hướng dẫn ôn tập thi cuối kì
                            </Typography>
                      </Box>

                      {/* Meeting Minutes */}
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          py: 1.5,
                          px: 1,
                          cursor: 'pointer',
                          '&:hover': { bgcolor: '#f5f5f5', borderRadius: 1 }
                        }}
                        onClick={() => navigate(`/meetingminutes/${sessionId}`)}
                      >
                        <DescriptionIcon sx={{ mr: 1.5, color: '#1976D2', fontSize: 20 }} />
                        <Typography variant="body2" sx={{ flexGrow: 1 }}>
                          Biên bản buổi học
                        </Typography>
                      </Box>

                      {/* Other Materials */}
                      {session.materials && session.materials.filter(m => {
                        const isVideo = m.type === 'library' && (m.category === 'Lecture' || m.file_type === 'video' || m.title?.toLowerCase().includes('video'));
                        const isAssignment = m.category === 'Exercise' || m.title?.toLowerCase().includes('question') || m.title?.toLowerCase().includes('assignment');
                        const isPDF = m.file_type === 'pdf' || m.filename?.toLowerCase().endsWith('.pdf');
                        return !isVideo && !isAssignment && !isPDF;
                      }).map((material, index) => (
                        <Box
                          key={material.materialid || index}
                          sx={{
                            display: 'flex',
                            alignItems: 'center',
                            py: 1.5,
                            px: 1,
                            cursor: 'pointer',
                            '&:hover': { bgcolor: '#f5f5f5', borderRadius: 1 }
                          }}
                          onClick={() => {
                            if (material.file_url) {
                              window.open(material.file_url, '_blank');
                            } else if (material.materialid) {
                              handleDownloadMaterial(material.materialid, material.filename);
                            }
                          }}
                        >
                          <LinkIcon sx={{ mr: 1.5, color: '#1976D2', fontSize: 20 }} />
                          <Typography variant="body2" sx={{ flexGrow: 1 }}>
                            {material.filename || material.title || 'Tài liệu'}
                          </Typography>
                          {material.subject && (
                            <Chip label={material.subject} size="small" sx={{ mr: 1 }} />
                          )}
                        </Box>
                      ))}
                    </Box>
                  </Box>
                </Collapse>
              </Box>
            </Paper>
          )}

          {activeTab === 1 && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Điểm số
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Tính năng đang được phát triển...
              </Typography>
            </Paper>
          )}

          {activeTab === 2 && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Năng lực
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Tính năng đang được phát triển...
              </Typography>
            </Paper>
          )}
        </Box>
      </Box>
    </Box>
  );
}

