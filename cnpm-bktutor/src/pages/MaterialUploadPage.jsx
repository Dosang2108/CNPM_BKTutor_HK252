import React, { useState, useEffect } from 'react';
import Layout from '../layouts/Layout';
import {
  Box, Typography, Card, CardContent, Grid, TextField, Button,
  List, ListItem, ListItemText, ListItemSecondary, IconButton,
  Alert, CircularProgress, Chip, Dialog, DialogTitle, DialogContent,
  DialogActions, Select, MenuItem, FormControl, InputLabel
} from '@mui/material';
import {
  CloudUpload, Download, Delete, Description, FilterList
} from '@mui/icons-material';
import api from '../services/api';

export default function MaterialUploadPage() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [subject, setSubject] = useState('General');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [filterSubject, setFilterSubject] = useState('all');

  useEffect(() => {
    fetchMaterials();
  }, []);

  const fetchMaterials = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/materials');
      setMaterials(response.data);
    } catch (err) {
      setError('Không thể tải danh sách tài liệu');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Check file size (16MB max)
      if (file.size > 16 * 1024 * 1024) {
        setError('File quá lớn (tối đa 16MB)');
        return;
      }
      setSelectedFile(file);
      setError('');
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Vui lòng chọn file');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('subject', subject);

    try {
      const response = await api.post('/api/materials/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.data.success) {
        setSuccess('Tải lên thành công!');
        setSelectedFile(null);
        setSubject('General');
        fetchMaterials();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Không thể tải lên file');
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (materialId, filename) => {
    try {
      const response = await api.get(`/api/materials/download/${materialId}`, {
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setError('Không thể tải xuống file');
    }
  };

  const handleDelete = async (materialId) => {
    if (!window.confirm('Bạn có chắc muốn xóa tài liệu này?')) return;

    try {
      const response = await api.delete(`/api/materials/${materialId}`);
      if (response.data.success) {
        setSuccess('Đã xóa tài liệu');
        fetchMaterials();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Không thể xóa tài liệu');
    }
  };

  const filteredMaterials = filterSubject === 'all' 
    ? materials 
    : materials.filter(m => m.subject === filterSubject);

  const subjects = ['General', 'Mathematics', 'Physics', 'Chemistry', 'Programming', 'English'];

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
        <Typography variant="h4" gutterBottom>
          <Description sx={{ mr: 1, verticalAlign: 'middle' }} />
          Quản lý Tài liệu
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        {/* Upload Section */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Tải lên tài liệu mới</Typography>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={4}>
                <FormControl fullWidth>
                  <InputLabel>Môn học</InputLabel>
                  <Select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    label="Môn học"
                  >
                    {subjects.map(s => (
                      <MenuItem key={s} value={s}>{s}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={5}>
                <Button
                  variant="outlined"
                  component="label"
                  fullWidth
                  startIcon={<CloudUpload />}
                >
                  {selectedFile ? selectedFile.name : 'Chọn file'}
                  <input
                    type="file"
                    hidden
                    onChange={handleFileSelect}
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.zip"
                  />
                </Button>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                  Chấp nhận: PDF, DOC, DOCX, PPT, PPTX, TXT, ZIP (tối đa 16MB)
                </Typography>
              </Grid>
              <Grid item xs={12} md={3}>
                <Button
                  variant="contained"
                  fullWidth
                  onClick={handleUpload}
                  disabled={!selectedFile || uploading}
                  startIcon={<CloudUpload />}
                >
                  {uploading ? 'Đang tải...' : 'Tải lên'}
                </Button>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Filter Section */}
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Box display="flex" alignItems="center" gap={2}>
              <FilterList />
              <FormControl sx={{ minWidth: 200 }}>
                <InputLabel>Lọc theo môn học</InputLabel>
                <Select
                  value={filterSubject}
                  onChange={(e) => setFilterSubject(e.target.value)}
                  label="Lọc theo môn học"
                >
                  <MenuItem value="all">Tất cả</MenuItem>
                  {subjects.map(s => (
                    <MenuItem key={s} value={s}>{s}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Typography variant="body2" color="text.secondary">
                Tổng: {filteredMaterials.length} tài liệu
              </Typography>
            </Box>
          </CardContent>
        </Card>

        {/* Materials List */}
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>Danh sách tài liệu</Typography>
            {filteredMaterials.length === 0 ? (
              <Alert severity="info">Chưa có tài liệu nào</Alert>
            ) : (
              <List>
                {filteredMaterials.map((material) => (
                  <ListItem
                    key={material.materialid}
                    sx={{
                      border: '1px solid #e0e0e0',
                      borderRadius: 2,
                      mb: 1,
                      '&:hover': { bgcolor: '#f5f5f5' }
                    }}
                    secondaryAction={
                      <Box>
                        <IconButton
                          edge="end"
                          color="primary"
                          onClick={() => handleDownload(material.materialid, material.filename)}
                          sx={{ mr: 1 }}
                        >
                          <Download />
                        </IconButton>
                        <IconButton
                          edge="end"
                          color="error"
                          onClick={() => handleDelete(material.materialid)}
                        >
                          <Delete />
                        </IconButton>
                      </Box>
                    }
                  >
                    <Description sx={{ mr: 2, color: 'primary.main' }} />
                    <ListItemText
                      primary={material.filename}
                      secondary={
                        <Box>
                          <Chip label={material.subject} size="small" sx={{ mr: 1 }} />
                          <Typography variant="caption" component="span">
                            Tải bởi: {material.uploadername} | {material.uploaddate}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            )}
          </CardContent>
        </Card>
      </Box>
    </Layout>
  );
}
