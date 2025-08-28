import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-edit-profile',
  templateUrl: './edit-profile.component.html',
  styleUrls: ['./edit-profile.component.css']
})
export class EditProfileComponent implements OnInit {
  profileForm: FormGroup;
  isLoading = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';
  userId: number = 0;

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService
  ) {
    this.profileForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.pattern(/^[0-9]{10,11}$/)]],
      dob: [''],
      address: ['', [Validators.maxLength(255)]]
    });
  }

  ngOnInit(): void {
    this.loadUserData();
  }

  loadUserData(): void {
    const userData = localStorage.getItem('user');
    const accessToken = localStorage.getItem('accessToken');
    
    if (!userData || !accessToken) {
      this.errorMessage = 'Không tìm thấy thông tin đăng nhập.';
      this.router.navigate(['/login']);
      return;
    }

    try {
      const userObj = JSON.parse(userData);
      this.userId = userObj.id || userObj.userId;
      
      if (!this.userId) {
        this.errorMessage = 'ID người dùng không hợp lệ.';
        return;
      }

      this.fetchUserProfile();
      
    } catch (error) {
      console.error('Lỗi parse user data:', error);
      this.errorMessage = 'Dữ liệu người dùng không hợp lệ.';
    }
  }

  fetchUserProfile(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.apiService.get<any>(`users/${this.userId}`).subscribe({
      next: (response) => {
        const userData = response.data || response;
        
        // Điền dữ liệu vào form
        this.profileForm.patchValue({
          fullName: userData.fullName || userData.name || '',
          email: userData.email || '',
          phone: userData.phone || '',
          dob: userData.dob ? this.formatDateForInput(userData.dob) : '',
          address: userData.address || ''
        });
        
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Lỗi API:', error);
        this.isLoading = false;
        
        if (error.status === 401) {
          this.errorMessage = 'Phiên đăng nhập đã hết hạn.';
          this.router.navigate(['/login']);
          return;
        }
        
        this.errorMessage = `Lỗi tải thông tin: ${error.message || 'Vui lòng thử lại sau'}`;
        
        // Fallback từ localStorage
        this.loadDataFromStorage();
      }
    });
  }

  loadDataFromStorage(): void {
    const userData = localStorage.getItem('user');
    if (userData) {
      try {
        const userObj = JSON.parse(userData);
        this.profileForm.patchValue({
          fullName: userObj.fullName || userObj.name || '',
          email: userObj.email || '',
          phone: userObj.phone || '',
          dob: userObj.dob ? this.formatDateForInput(userObj.dob) : '',
          address: userObj.address || ''
        });
      } catch (error) {
        console.error('Lỗi load từ localStorage:', error);
      }
    }
  }

  onSubmit(): void {
    if (this.profileForm.invalid) {
      this.markFormGroupTouched();
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const formData = this.profileForm.value;
    
    // Format lại dữ liệu trước khi gửi
    const updateData = {
      fullName: formData.fullName.trim(),
      email: formData.email.trim(),
      phone: formData.phone ? formData.phone.trim() : null,
      dob: formData.dob || null,
      address: formData.address ? formData.address.trim() : null
    };

    this.apiService.put<any>(`users/${this.userId}`, updateData).subscribe({
      next: (response) => {
        console.log('Cập nhật thành công:', response);
        this.isSaving = false;
        this.successMessage = 'Cập nhật thông tin thành công!';
        
        // Cập nhật localStorage với dữ liệu mới
        const updatedUser = response.data || response;
        localStorage.setItem('user', JSON.stringify(updatedUser));
        
        // Chuyển về trang profile sau 2 giây
        setTimeout(() => {
          this.router.navigate(['/user/thongtincanhan']);
        }, 2000);
      },
      error: (error) => {
        console.error('Lỗi cập nhật:', error);
        this.isSaving = false;
        
        if (error.status === 401) {
          this.errorMessage = 'Phiên đăng nhập đã hết hạn.';
          this.router.navigate(['/login']);
          return;
        } else if (error.status === 422) {
          this.errorMessage = 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.';
        } else if (error.status === 409) {
          this.errorMessage = 'Email này đã được sử dụng.';
        } else {
          this.errorMessage = `Lỗi cập nhật: ${error.message || 'Vui lòng thử lại sau'}`;
        }
      }
    });
  }

  markFormGroupTouched(): void {
    Object.keys(this.profileForm.controls).forEach(key => {
      const control = this.profileForm.get(key);
      if (control) {
        control.markAsTouched();
      }
    });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.profileForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  getFieldError(fieldName: string): string {
    const field = this.profileForm.get(fieldName);
    if (field?.errors) {
      if (field.errors['required']) {
        return `${this.getFieldLabel(fieldName)} là bắt buộc`;
      }
      if (field.errors['email']) {
        return 'Email không đúng định dạng';
      }
      if (field.errors['minlength']) {
        return `${this.getFieldLabel(fieldName)} phải có ít nhất ${field.errors['minlength'].requiredLength} ký tự`;
      }
      if (field.errors['maxlength']) {
        return `${this.getFieldLabel(fieldName)} không được quá ${field.errors['maxlength'].requiredLength} ký tự`;
      }
      if (field.errors['pattern']) {
        return 'Số điện thoại không đúng định dạng (10-11 số)';
      }
    }
    return '';
  }

  getFieldLabel(fieldName: string): string {
    const labels: { [key: string]: string } = {
      fullName: 'Họ và tên',
      email: 'Email',
      phone: 'Số điện thoại',
      dob: 'Ngày sinh',
      address: 'Địa chỉ'
    };
    return labels[fieldName] || fieldName;
  }

  formatDateForInput(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  }

  cancel(): void {
    this.router.navigate(['/user/thongtincanhan']);
  }

  resetForm(): void {
    this.loadUserData();
    this.errorMessage = '';
    this.successMessage = '';
  }
}