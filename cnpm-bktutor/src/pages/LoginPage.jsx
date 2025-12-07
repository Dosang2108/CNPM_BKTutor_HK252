import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Typography,
  Select,
  MenuItem,
  FormControl,
  IconButton,
  Paper
} from '@mui/material';
import { useState, useEffect } from 'react';
import LanguageIcon from '@mui/icons-material/Language';
import PersonIcon from '@mui/icons-material/Person';
import CookieIcon from '@mui/icons-material/Cookie';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';

export default function LoginPage() {
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [identity, setIdentity] = useState(null);
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState('vi');

  const fetchidentity = async () => {
    try {
      setLoading(true);
      const res = await fetch('http://localhost:8080/api/identity', {
        method: "GET",
        credentials: "include"
      });
      const data = await res.json();
      setIdentity(data);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  // Handle ticket from SSO redirect
  useEffect(() => {
    const ticket = searchParams.get('ticket');
    if (ticket) {
      // Validate ticket and set session cookie
      const validateTicket = async () => {
        try {
          const res = await fetch(`http://localhost:8080/api/validate-ticket?ticket=${ticket}`, {
            method: 'GET',
            credentials: 'include'
          });
          const data = await res.json();
          if (data.success) {
            // Remove ticket from URL
            navigate('/login', { replace: true });
            // Fetch identity after ticket validation
            await fetchidentity();
          } else {
            setError('Xác thực không thành công. Vui lòng thử lại.');
          }
        } catch (err) {
          console.error('Ticket validation error:', err);
          setError('Lỗi khi xác thực. Vui lòng thử lại.');
        }
      };
      validateTicket();
    } else {
      // No ticket, just fetch identity
      const run = async () => {
        await fetchidentity();
      };
      run();
    }
  }, [searchParams, navigate]);

  useEffect(() => {
    if (!identity) return;
    switch (identity.role) {
      case "admin":
        navigate("/adminhome");
        break;
      case "student":
        navigate("/studenthome");
        break;
      case "tutor":
        navigate("/tutorhome");
        break;
      default:
        navigate("/login");
        break;
    }
  }, [identity, navigate]);

  const handleHCMUTLogin = () => {
    window.location.href = "http://localhost:8000/sso/login?service=http://localhost:5173/login";
  };

  const handleAdminLogin = () => {
    window.location.href = "http://localhost:8000/admin";
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#f5f5f5' }}>
      {/* Header */}
      <Box sx={{ bgcolor: '#1976D2', color: 'white', py: 1.5, px: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: 1400, mx: 'auto' }}>
          <Box sx={{ display: 'flex', gap: 3 }}>
            <Typography
              component="a"
              href="/"
              sx={{ color: 'white', textDecoration: 'none', cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
            >
              Trang chủ
            </Typography>
            <Typography
              component="a"
              href="#"
              sx={{ color: 'white', textDecoration: 'none', cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
            >
              BKEL Cũ
            </Typography>
            <Typography
              component="a"
              href="#"
              sx={{ color: 'white', textDecoration: 'none', cursor: 'pointer', '&:hover': { opacity: 0.8 } }}
            >
              Khóa học
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <Select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                sx={{
                  color: 'white',
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255, 255, 255, 0.5)' },
                  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255, 255, 255, 0.8)' },
                  '& .MuiSvgIcon-root': { color: 'white' }
                }}
              >
                <MenuItem value="vi">Vietnamese (vi)</MenuItem>
                <MenuItem value="en">English (en)</MenuItem>
              </Select>
            </FormControl>
            <Button
              variant="outlined"
              sx={{
                borderColor: 'white',
                color: 'white',
                '&:hover': { borderColor: 'white', bgcolor: 'rgba(255, 255, 255, 0.1)' }
              }}
            >
              Đăng nhập
            </Button>
          </Box>
        </Box>
      </Box>

      {/* Main Content */}
      <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', py: 4 }}>
        <Paper
          elevation={3}
          sx={{
            width: '100%',
            maxWidth: 500,
            p: 4,
            borderRadius: 2
          }}
        >
          {/* Logo */}
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 4 }}>
            <Box
              component="img"
              src="/bk-logo.png"
              alt="BK Logo"
              sx={{
                width: 120,
                height: 'auto',
                mb: 1
              }}
            />
          </Box>

          {/* Login Text */}
          <Typography
            variant="body1"
            sx={{
              textAlign: 'center',
              color: '#666',
              mb: 3,
              fontSize: '0.95rem'
            }}
          >
            Đăng nhập bằng tài khoản của bạn trên:
          </Typography>

          {/* Login Buttons */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mb: 3 }}>
            <Button
              variant="outlined"
              fullWidth
              onClick={handleHCMUTLogin}
              sx={{
                py: 1.5,
                borderColor: '#ddd',
                color: '#333',
                textTransform: 'none',
                fontSize: '1rem',
                justifyContent: 'flex-start',
                '&:hover': {
                  borderColor: '#1976D2',
                  bgcolor: 'rgba(25, 118, 210, 0.04)'
                }
              }}
              startIcon={<PersonIcon />}
            >
              Tài khoản HCMUT (HCMUT account)
            </Button>

            <Button
              variant="outlined"
              fullWidth
              onClick={handleAdminLogin}
              sx={{
                py: 1.5,
                borderColor: '#ddd',
                color: '#333',
                textTransform: 'none',
                fontSize: '1rem',
                justifyContent: 'flex-start',
                '&:hover': {
                  borderColor: '#1976D2',
                  bgcolor: 'rgba(25, 118, 210, 0.04)'
                }
              }}
            >
              Quản trị viên
            </Button>
          </Box>

          {/* Language and Cookie */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 3 }}>
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <Select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                sx={{ fontSize: '0.875rem' }}
              >
                <MenuItem value="vi">Vietnamese (vi)</MenuItem>
                <MenuItem value="en">English (en)</MenuItem>
              </Select>
            </FormControl>
            <Button
              variant="contained"
              size="small"
              startIcon={<CookieIcon />}
              sx={{
                bgcolor: '#1976D2',
                textTransform: 'none',
                fontSize: '0.875rem',
                '&:hover': { bgcolor: '#1565C0' }
              }}
            >
              Thông báo từ các Cookies
            </Button>
          </Box>
        </Paper>
      </Box>

      {/* Footer */}
      <Box sx={{ bgcolor: '#424242', color: 'white', py: 3, px: 4 }}>
        <Box sx={{ maxWidth: 1400, mx: 'auto' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
            Tổ kỹ thuật / Technician
          </Typography>
          <Typography variant="body2" sx={{ mb: 0.5 }}>
            Email: <a href="mailto:ddthu@hcmut.edu.vn" style={{ color: '#90CAF9' }}>ddthu@hcmut.edu.vn</a>
          </Typography>
          <Typography variant="body2" sx={{ mb: 1, fontSize: '0.85rem' }}>
            Quý Thầy/Cô chưa có tài khoản (hoặc quên mật khẩu) nhà trường vui lòng liên hệ Trung tâm Dữ liệu & Công nghệ Thông tin, phòng 109 nhà A5 để được hỗ trợ.
          </Typography>
          <Typography variant="body2" sx={{ mb: 0.5, fontSize: '0.85rem', fontStyle: 'italic' }}>
            (For HCMUT account, please contact to: Data and Information Technology Center)
          </Typography>
          <Typography variant="body2" sx={{ mb: 0.5 }}>
            Email: <a href="mailto:dl-cntt@hcmut.edu.vn" style={{ color: '#90CAF9' }}>dl-cntt@hcmut.edu.vn</a>
          </Typography>
          <Typography variant="body2">
            ĐT (Tel.): <a href="tel:+84838647256" style={{ color: '#90CAF9' }}>(84-8) 38647256 - 7200</a>
          </Typography>
          <Typography
            variant="body2"
            sx={{
              textAlign: 'center',
              mt: 3,
              pt: 2,
              borderTop: '1px solid rgba(255, 255, 255, 0.2)',
              fontSize: '0.8rem',
              opacity: 0.8
            }}
          >
            Copyright 2007-2023 BKEL - Phát triển dựa trên Moodle
          </Typography>
        </Box>
      </Box>

      {/* Floating Action Buttons */}
      <Box
        sx={{
          position: 'fixed',
          right: 20,
          bottom: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 1
        }}
      >
        <IconButton
          sx={{
            bgcolor: '#1976D2',
            color: 'white',
            '&:hover': { bgcolor: '#1565C0' }
          }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ArrowUpwardIcon />
        </IconButton>
        <IconButton
          sx={{
            bgcolor: '#1976D2',
            color: 'white',
            '&:hover': { bgcolor: '#1565C0' }
          }}
        >
          <HelpOutlineIcon />
        </IconButton>
      </Box>
    </Box>
  );
}
