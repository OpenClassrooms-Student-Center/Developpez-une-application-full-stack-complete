import { Routes } from '@angular/router';
import { authGuard } from './core/guard/auth.guard';
import { HomeComponent } from './pages/home/home.component';

export const routes: Routes = [
    {
        path: '',
        component: HomeComponent
    },
    {
        path: 'login',
        loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
    },
    {
        path: 'signup',
        loadComponent: () => import('./pages/signup/signup.component').then(m => m.SignupComponent)
    },
    {
        path: 'topics',
        loadComponent: () => import('./pages/topics/topics.component').then(m => m.TopicsComponent),
        canActivate: [authGuard]
    },
    {
        path: 'posts',
        loadComponent: () => import('./pages/posts/posts.component').then(m => m.PostsComponent),
        canActivate: [authGuard]
    },
    {
        path: 'posts/new',
        loadComponent: () => import('./pages/createpost/createpost.component').then(m => m.CreatepostComponent),
        canActivate: [authGuard]
    },
    {
        path: 'posts/:id',
        loadComponent: () => import('./pages/post-detail/post-detail.component').then(m => m.PostDetailComponent),
        canActivate: [authGuard]
    },
    {
        path: 'profile',
        loadComponent: () => import('./pages/profile/profile.component').then(m => m.ProfileComponent),
        canActivate: [authGuard]
    },
];
