import { AppData, Category, Dish, RestaurantConfig, Review } from '../types';
import {
  changeAdminPasswordInCloud,
  deleteCategoryFromCloud,
  deleteDishFromCloud,
  deleteReviewFromCloud,
  fetchAdminStatusFromCloud,
  fetchRestaurantDataFromCloud,
  loginAdminWithPasswordInCloud,
  replaceAllCloudData,
  saveCategoriesOrderToCloud,
  saveCategoryToCloud,
  saveConfigToCloud,
  saveDishToCloud,
  saveReviewToCloud,
  setupInitialAdminPasswordInCloud,
  subscribeToRestaurantDataFromCloud,
} from './firestoreService';

export interface AdminAuthStatus {
  configured: boolean;
  envManaged: boolean;
}

export async function fetchRestaurantData(): Promise<AppData> {
  return fetchRestaurantDataFromCloud();
}

export function subscribeToLiveUpdates(onData: (data: AppData) => void): () => void {
  return subscribeToRestaurantDataFromCloud(onData);
}

export async function fetchAdminStatus(): Promise<AdminAuthStatus> {
  return fetchAdminStatusFromCloud();
}

export async function setupInitialAdminPassword(
  password: string
): Promise<{ token: string; envManaged: boolean }> {
  return setupInitialAdminPasswordInCloud(password);
}

export async function loginAdminWithPassword(
  password: string
): Promise<{ token: string; envManaged: boolean }> {
  return loginAdminWithPasswordInCloud(password);
}

export async function changeAdminPassword(
  _token: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean; token: string }> {
  return changeAdminPasswordInCloud(currentPassword, newPassword);
}

export async function apiSaveConfig(token: string, config: RestaurantConfig): Promise<AppData> {
  return saveConfigToCloud(token, config);
}

export async function apiSaveDish(token: string, dish: Dish): Promise<AppData> {
  return saveDishToCloud(token, dish);
}

export async function apiDeleteDish(token: string, dishId: string): Promise<AppData> {
  return deleteDishFromCloud(token, dishId);
}

export async function apiSaveCategory(token: string, category: Category): Promise<AppData> {
  return saveCategoryToCloud(token, category);
}

export async function apiSaveCategoriesOrder(
  token: string,
  categories: Category[]
): Promise<AppData> {
  return saveCategoriesOrderToCloud(token, categories);
}

export async function apiDeleteCategory(token: string, catId: string): Promise<AppData> {
  return deleteCategoryFromCloud(token, catId);
}

export async function apiSaveReview(token: string, review: Review): Promise<AppData> {
  return saveReviewToCloud(token, review);
}

export async function apiDeleteReview(token: string, reviewId: string): Promise<AppData> {
  return deleteReviewFromCloud(token, reviewId);
}

export async function apiReplaceAllData(token: string, data: AppData): Promise<AppData> {
  return replaceAllCloudData(token, data, true);
}
