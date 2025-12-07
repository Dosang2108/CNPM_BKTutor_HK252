import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../layouts/Layout';
import { 
  Box, Typography, Rating, TextField, Button, Card, CardContent, 
  Avatar, Grid, CircularProgress, Alert, Divider 
} from '@mui/material';
import { Star, Person } from '@mui/icons-material';
import api from '../services/api';

export default function RatingPage() {
  const { tutorId } = useParams();
  const navigate = useNavigate();
  const [ratings, setRatings] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [ratingCount, setRatingCount] = useState(0);
  const [newRating, setNewRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [tutorInfo, setTutorInfo] = useState(null);

  useEffect(() => {
    fetchRatings();
    fetchTutorInfo();
  }, [tutorId]);

  const fetchTutorInfo = async () => {
    try {
      const response = await api.get(`/api/user?id=${tutorId}`);
      setTutorInfo(response.data);
    } catch (err) {
      console.error('Error fetching tutor info:', err);
    }
  };

  const fetchRatings = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/api/ratings/${tutorId}`);
      setRatings(response.data.ratings);
      setAverageRating(response.data.average);
      setRatingCount(response.data.count);
    } catch (err) {
      setError('Không thể tải đánh giá');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitRating = async () => {
    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.post('/api/ratings', {
        tutorid: tutorId,
        rating: newRating,
        comment: comment
      });

      if (response.data.success) {
        setSuccess('Đánh giá thành công!');
        setComment('');
        setNewRating(5);
        fetchRatings();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Không thể gửi đánh giá');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRating = async (ratingId) => {
    if (!window.confirm('Bạn có chắc muốn xóa đánh giá này?')) return;

    try {
      const response = await api.delete(`/api/ratings/${ratingId}`);
      if (response.data.success) {
        setSuccess('Đã xóa đánh giá');
        fetchRatings();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Không thể xóa đánh giá');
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
      <Box sx={{ maxWidth: 1000, margin: '0 auto', padding: 3 }}>
        <Button onClick={() => navigate(-1)} sx={{ mb: 2 }}>
          ← Quay lại
        </Button>

        {/* Tutor Info */}
        {tutorInfo && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box display="flex" alignItems="center" gap={2}>
                <Avatar sx={{ width: 60, height: 60, bgcolor: 'primary.main' }}>
                  <Person fontSize="large" />
                </Avatar>
                <Box>
                  <Typography variant="h5">{tutorInfo.name}</Typography>
                  <Typography color="text.secondary">{tutorInfo.major}</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Rating Summary */}
        <Card sx={{ mb: 3, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
          <CardContent>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={6}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Typography variant="h2">{averageRating.toFixed(1)}</Typography>
                  <Box>
                    <Rating value={averageRating} readOnly precision={0.1} size="large" />
                    <Typography variant="body2">{ratingCount} đánh giá</Typography>
                  </Box>
                </Box>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Submit New Rating */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Đánh giá gia sư này</Typography>
            
            {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
            {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

            <Box sx={{ mb: 2 }}>
              <Typography component="legend">Số sao</Typography>
              <Rating
                value={newRating}
                onChange={(event, newValue) => setNewRating(newValue)}
                size="large"
              />
            </Box>

            <TextField
              fullWidth
              multiline
              rows={4}
              label="Nhận xét của bạn"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              sx={{ mb: 2 }}
            />

            <Button
              variant="contained"
              onClick={handleSubmitRating}
              disabled={submitting}
            >
              {submitting ? 'Đang gửi...' : 'Gửi đánh giá'}
            </Button>
          </CardContent>
        </Card>

        {/* Existing Ratings */}
        <Typography variant="h6" gutterBottom>Các đánh giá</Typography>
        {ratings.length === 0 ? (
          <Alert severity="info">Chưa có đánh giá nào</Alert>
        ) : (
          ratings.map((rating) => (
            <Card key={rating.ratingid} sx={{ mb: 2 }}>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="start">
                  <Box>
                    <Box display="flex" alignItems="center" gap={1} mb={1}>
                      <Avatar sx={{ width: 32, height: 32 }}>
                        {rating.studentname.charAt(0)}
                      </Avatar>
                      <Typography variant="subtitle1">{rating.studentname}</Typography>
                    </Box>
                    <Rating value={rating.rating} readOnly size="small" />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      {rating.date}
                    </Typography>
                    <Typography variant="body1" sx={{ mt: 2 }}>
                      {rating.comment}
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    color="error"
                    onClick={() => handleDeleteRating(rating.ratingid)}
                  >
                    Xóa
                  </Button>
                </Box>
              </CardContent>
            </Card>
          ))
        )}
      </Box>
    </Layout>
  );
}
