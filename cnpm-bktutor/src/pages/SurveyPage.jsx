import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import NavigationBar from '../components/navigationbar.jsx';
import {
  Box,
  Typography,
  Paper,
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
  FormLabel,
  TextField,
  Button,
  CircularProgress,
  Alert,
  Rating,
  Divider
} from '@mui/material';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';

const API_URL = 'http://localhost:8080';

export default function SurveyPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    q1_rating: 0,
    q2_rating: 0,
    q3_rating: 0,
    q4_rating: 0,
    q5_rating: 0,
    comment: ''
  });

  useEffect(() => {
    if (sessionId) {
      fetchSessionDetail();
    }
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
      console.error('Error fetching session:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      // Calculate average rating
      const ratings = [
        formData.q1_rating,
        formData.q2_rating,
        formData.q3_rating,
        formData.q4_rating,
        formData.q5_rating
      ].filter(r => r > 0);
      
      const avgRating = ratings.length > 0 
        ? Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length)
        : 0;

      // Store survey response (you might want to create an API endpoint for this)
      // For now, just show success message
      setSubmitted(true);
      
      // Optionally, you can create a survey_responses.csv or API endpoint
      alert('Cảm ơn bạn đã tham gia khảo sát!');
    } catch (error) {
      console.error('Error submitting survey:', error);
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
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f5f5' }}>
      <NavigationBar />
      
      <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
            Khảo sát học phần
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
            STUDENT SATISFACTION SURVEY ON COURSE
          </Typography>
          
          <Typography variant="h6" sx={{ mb: 2 }}>
            {session.title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
            Giảng viên: {session.tutor.name}
          </Typography>

          {submitted ? (
            <Alert severity="success" sx={{ mb: 2 }}>
              Cảm ơn bạn đã tham gia khảo sát! Phản hồi của bạn đã được ghi nhận.
            </Alert>
          ) : (
            <Box>
              <FormControl component="fieldset" sx={{ mb: 3, width: '100%' }}>
                <FormLabel component="legend" sx={{ mb: 2, fontWeight: 600 }}>
                  1. Đánh giá về nội dung khóa học
                </FormLabel>
                <Rating
                  value={formData.q1_rating}
                  onChange={(event, newValue) => {
                    setFormData({ ...formData, q1_rating: newValue || 0 });
                  }}
                  icon={<StarIcon fontSize="inherit" />}
                  emptyIcon={<StarBorderIcon fontSize="inherit" />}
                  size="large"
                />
              </FormControl>

              <Divider sx={{ my: 3 }} />

              <FormControl component="fieldset" sx={{ mb: 3, width: '100%' }}>
                <FormLabel component="legend" sx={{ mb: 2, fontWeight: 600 }}>
                  2. Đánh giá về phương pháp giảng dạy
                </FormLabel>
                <Rating
                  value={formData.q2_rating}
                  onChange={(event, newValue) => {
                    setFormData({ ...formData, q2_rating: newValue || 0 });
                  }}
                  icon={<StarIcon fontSize="inherit" />}
                  emptyIcon={<StarBorderIcon fontSize="inherit" />}
                  size="large"
                />
              </FormControl>

              <Divider sx={{ my: 3 }} />

              <FormControl component="fieldset" sx={{ mb: 3, width: '100%' }}>
                <FormLabel component="legend" sx={{ mb: 2, fontWeight: 600 }}>
                  3. Đánh giá về tài liệu học tập
                </FormLabel>
                <Rating
                  value={formData.q3_rating}
                  onChange={(event, newValue) => {
                    setFormData({ ...formData, q3_rating: newValue || 0 });
                  }}
                  icon={<StarIcon fontSize="inherit" />}
                  emptyIcon={<StarBorderIcon fontSize="inherit" />}
                  size="large"
                />
              </FormControl>

              <Divider sx={{ my: 3 }} />

              <FormControl component="fieldset" sx={{ mb: 3, width: '100%' }}>
                <FormLabel component="legend" sx={{ mb: 2, fontWeight: 600 }}>
                  4. Đánh giá về sự hỗ trợ của giảng viên
                </FormLabel>
                <Rating
                  value={formData.q4_rating}
                  onChange={(event, newValue) => {
                    setFormData({ ...formData, q4_rating: newValue || 0 });
                  }}
                  icon={<StarIcon fontSize="inherit" />}
                  emptyIcon={<StarBorderIcon fontSize="inherit" />}
                  size="large"
                />
              </FormControl>

              <Divider sx={{ my: 3 }} />

              <FormControl component="fieldset" sx={{ mb: 3, width: '100%' }}>
                <FormLabel component="legend" sx={{ mb: 2, fontWeight: 600 }}>
                  5. Đánh giá tổng thể về khóa học
                </FormLabel>
                <Rating
                  value={formData.q5_rating}
                  onChange={(event, newValue) => {
                    setFormData({ ...formData, q5_rating: newValue || 0 });
                  }}
                  icon={<StarIcon fontSize="inherit" />}
                  emptyIcon={<StarBorderIcon fontSize="inherit" />}
                  size="large"
                />
              </FormControl>

              <Divider sx={{ my: 3 }} />

              <TextField
                fullWidth
                multiline
                rows={4}
                label="Ý kiến đóng góp (tùy chọn)"
                value={formData.comment}
                onChange={(e) => setFormData({ ...formData, comment: e.target.value })}
                sx={{ mb: 3 }}
              />

              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                <Button variant="outlined" onClick={() => navigate(-1)}>
                  Hủy
                </Button>
                <Button variant="contained" onClick={handleSubmit}>
                  Gửi khảo sát
                </Button>
              </Box>
            </Box>
          )}
        </Paper>
      </Box>
    </Box>
  );
}


