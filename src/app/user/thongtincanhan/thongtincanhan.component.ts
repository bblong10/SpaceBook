import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'thongtincanhan',
  templateUrl: './thongtincanhan.component.html',
  styleUrls: ['./thongtincanhan.component.css'],
})
export class ThongTinCaNhanComponent implements OnInit {
  user: any = {}; // Biến lưu thông tin người dùng
  userId: number = 0; // ID người dùng từ URL
  isLoading: boolean = false; // Biến loading
  errorMessage: string = ''; // Biến lưu thông báo lỗi

  constructor(
    private route: ActivatedRoute, 
    private apiService: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadUserProfile();
  }

  // Tải thông tin người dùng
  loadUserProfile(): void {
    // Bước 1: Kiểm tra localStorage
    const userData = localStorage.getItem('user');
    const accessToken = localStorage.getItem('accessToken');
    
    if (!userData || !accessToken) {
      this.errorMessage = 'Không tìm thấy thông tin đăng nhập. Vui lòng đăng nhập lại.';
      this.redirectToLogin();
      return;
    }

    try {
      const userObj = JSON.parse(userData);
      this.userId = userObj.id || userObj.userId;
      
      if (!this.userId) {
        this.errorMessage = 'ID người dùng không hợp lệ.';
        this.setFallbackData(); // Dùng dữ liệu mẫu để test
        return;
      }

      // Bước 2: Gọi API để lấy thông tin chi tiết
      this.fetchUserProfile();
      
    } catch (error) {
      console.error('Lỗi parse localStorage:', error);
      this.errorMessage = 'Dữ liệu người dùng không hợp lệ.';
      this.setFallbackData();
    }
  }

  // Gọi API để lấy thông tin người dùng
  fetchUserProfile(): void {
    this.isLoading = true;
    this.errorMessage = '';

    console.log('Đang tải thông tin người dùng với ID:', this.userId);

    // Sử dụng API endpoint phù hợp với backend của bạn
    this.apiService.get<any>(`users/${this.userId}`).subscribe({
      next: (response) => {
        console.log('API Response:', response);
        // Xử lý response từ API - có thể data nằm trong response.data
        this.user = response.data || response;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi API:', error);
        this.isLoading = false;
        
        // Xử lý các loại lỗi khác nhau
        if (error.status === 404) {
          this.errorMessage = 'Không tìm thấy thông tin người dùng.';
        } else if (error.status === 401) {
          this.errorMessage = 'Phiên đăng nhập đã hết hạn.';
          this.redirectToLogin();
          return;
        } else if (error.status === 0) {
          this.errorMessage = 'Không thể kết nối đến server (http://localhost:8000).';
        } else if (error.status === 500) {
          this.errorMessage = 'Lỗi server nội bộ.';
        } else {
          this.errorMessage = `Lỗi ${error.status}: ${error.message || 'Có lỗi xảy ra khi tải thông tin'}`;
        }
        
        // Fallback về dữ liệu từ localStorage
        this.setFallbackData();
      }
    });
  }

  // Lấy dữ liệu từ localStorage khi API lỗi
  setFallbackData(): void {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const userObj = JSON.parse(userData);
        this.user = {
          id: userObj.id || this.userId,
          fullName: userObj.fullName || userObj.name || '',
          email: userObj.email || '',
          phone: userObj.phone || '',
          dob: userObj.dob || userObj.dateOfBirth || '',
          address: userObj.address || '',
          avatar: userObj.avatar || '',
          role: userObj.role || 'user'
        };
        console.log('Sử dụng dữ liệu từ localStorage:', this.user);
      } catch (error) {
        console.error('Lỗi parse user data:', error);
        this.user = {};
      }
    } else {
      this.user = {};
    }
  }

  // Chỉnh sửa thông tin
  editProfile(): void {
    // Điều hướng đến trang chỉnh sửa
    this.router.navigate(['/user/edit-profile', this.userId]);
  }

  // Đăng xuất
  logout(): void {
    localStorage.removeItem('user');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken'); // Nếu có
    this.router.navigate(['/login']);
  }

  // Reload lại dữ liệu
  reloadData(): void {
    this.errorMessage = '';
    this.loadUserProfile();
  }

  // Chuyển về trang login
  private redirectToLogin(): void {
    setTimeout(() => {
      this.router.navigate(['/login']);
    }, 2000);
  }

  // Format ngày sinh
  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
  }
}