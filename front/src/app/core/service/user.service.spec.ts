import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UserService } from './user.service';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { UpdateProfileRequest, UpdatedUserProfile, UserProfile } from '../model/user.interface';
import { provideHttpClient } from '@angular/common/http';

describe('UserService', () => {
  let userService: UserService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        UserService
      ]
    });
    userService = TestBed.inject(UserService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(userService).toBeTruthy();
  });

  it('should get user profile', () => {
    const mockProfile: UserProfile = { id: 1, email: 'test@test.com', username: 'test' };

    userService.profile().subscribe(profile => {
      expect(profile).toEqual(mockProfile);
    });

    const req = httpMock.expectOne('http://localhost:8080/api/users/me');
    expect(req.request.method).toBe('GET');
    req.flush(mockProfile);
  });

  it('should update user profile', () => {
    const request: UpdateProfileRequest = { email: 'test@test.com', username: 'test', password: 'Password123!' };
    const mockResponse: UpdatedUserProfile = { id: 1, email: 'test@test.com', username: 'test', token: 'token' };

    userService.update(request).subscribe(response => {
      expect(response).toEqual(mockResponse);
    });

    const req = httpMock.expectOne('http://localhost:8080/api/users/me');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(request);
    req.flush(mockResponse);
  });
});
