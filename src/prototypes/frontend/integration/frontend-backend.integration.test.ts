import AsyncStorage from '@react-native-async-storage/async-storage';
import { MongoClient } from 'mongodb';
import { authService } from '../src/services/authService';
import { usersService } from '../src/services/usersService';
import { suitsService } from '../src/services/suitsService';
import { ordersService } from '../src/services/ordersService';
import { apiRequest } from '../src/services/apiService';
import { completeScanUpload, getMyScans, initiateScan } from '../src/services/scanService';

const mongoUri = process.env.TEST_MONGO_URI || 'mongodb://localhost:27018/3drobe_test';
const mongoDbName = process.env.TEST_MONGO_DB || '3drobe_test';

describe('Frontend API integration against real backend', () => {
  let mongoClient: MongoClient;

  const randomEmail = (prefix: string) => `${prefix}.${Date.now()}.${Math.random().toString(36).slice(2)}@example.com`;

  const setAuthToken = async (token: string) => {
    await AsyncStorage.setItem('authToken', token);
  };

  const updateUserByEmail = async (
    email: string,
    updates: Record<string, unknown>,
  ) => {
    await mongoClient
      .db(mongoDbName)
      .collection('users')
      .updateOne({ email }, { $set: updates });
  };

  beforeAll(async () => {
    mongoClient = new MongoClient(mongoUri);
    await mongoClient.connect();
  });

  afterAll(async () => {
    await mongoClient.close();
  });

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('login/session persistence with refresh token', async () => {
    const email = randomEmail('integration.customer.login');
    const password = 'TestPass123!';

    const registration = await authService.register('Integration Customer', email, password, 'customer');
    expect(registration.success).toBe(true);
    expect(registration.data?.user_access_token).toBeDefined();

    await updateUserByEmail(email, { isEmailVerified: true, accountStatus: 'active' });

    const login = await authService.login(email, password, true);
    expect(login.success).toBe(true);
    expect(login.data?.refresh_token).toBeDefined();

    await setAuthToken(login.data!.user_access_token);
    const me = await usersService.getMe();

    expect(me.success).toBe(true);
    expect(me.data?.email).toBe(email);

    const refresh = await apiRequest<{ user_access_token: string; refresh_token: string }>('/auth/refresh', {
      method: 'POST',
      authMode: 'none',
      body: { refreshToken: login.data!.refresh_token },
    });

    expect(refresh.success).toBe(true);
    expect(refresh.data?.user_access_token).toBeDefined();
    expect(refresh.data?.refresh_token).toBeDefined();
  });

  test('place order from frontend API client', async () => {
    const tailorEmail = randomEmail('integration.tailor');
    const tailorPassword = 'TailorPass123!';
    const customerEmail = randomEmail('integration.customer.order');
    const customerPassword = 'CustomerPass123!';

    const tailorRegistration = await authService.register('Integration Tailor', tailorEmail, tailorPassword, 'tailor');
    expect(tailorRegistration.success).toBe(true);

    await updateUserByEmail(tailorEmail, {
      isEmailVerified: true,
      accountStatus: 'active',
      role: 'tailor',
    });

    const tailorLogin = await authService.login(tailorEmail, tailorPassword, false);
    expect(tailorLogin.success).toBe(true);
    await setAuthToken(tailorLogin.data!.user_access_token);

    const createdSuit = await suitsService.createSuit({
      name: 'Integration Test Suit',
      description: 'Suit used for API integration test',
      basePrice: 799,
      category: 'two-piece',
      availableFabrics: [
        {
          fabricId: 'f-001',
          name: 'Italian Wool',
          priceModifier: 120,
        },
      ],
      availableStyles: [
        {
          styleId: 's-001',
          name: 'Slim Fit',
          priceModifier: 80,
        },
      ],
      availableColors: ['Navy'],
    });

    expect(createdSuit.success).toBe(true);
    expect(createdSuit.data?._id).toBeDefined();

    const customerRegistration = await authService.register('Integration Customer', customerEmail, customerPassword, 'customer');
    expect(customerRegistration.success).toBe(true);

    await setAuthToken(customerRegistration.data!.user_access_token);

    const measurement = await apiRequest<{ _id: string }>('/measurements', {
      method: 'POST',
      body: {
        height: 180,
        chest: 100,
        waist: 82,
        hips: 96,
        source: 'manual',
      },
      authMode: 'required',
    });

    expect(measurement.success).toBe(true);
    expect(measurement.data?._id).toBeDefined();

    const order = await ordersService.createOrder({
      suitTemplateId: createdSuit.data!._id,
      measurementId: measurement.data!._id,
      selectedFabric: {
        fabricId: 'f-001',
        name: 'Italian Wool',
        priceModifier: 120,
      },
      selectedStyle: {
        styleId: 's-001',
        name: 'Slim Fit',
        priceModifier: 80,
      },
      selectedColor: 'Navy',
      deliveryAddress: {
        street: '123 Integration Street',
        city: 'Toronto',
        state: 'Ontario',
        postalCode: 'M5V 1A1',
        country: 'Canada',
      },
      customerNotes: 'Integration test order',
    });

    expect(order.success).toBe(true);
    expect(order.data?._id).toBeDefined();
    expect(order.data?.status).toBe('pending');
  });

  test('scan initiate and status flow', async () => {
    const customerEmail = randomEmail('integration.customer.scan');
    const customerPassword = 'ScanPass123!';

    const customerRegistration = await authService.register('Scan Customer', customerEmail, customerPassword, 'customer');
    expect(customerRegistration.success).toBe(true);

    await setAuthToken(customerRegistration.data!.user_access_token);

    const initiated = await initiateScan(182, 2);
    expect(initiated.success).toBe(true);
    expect(initiated.data?.scanId).toBeDefined();
    expect(initiated.data?.uploadUrls?.length).toBe(2);

    const completed = await completeScanUpload(initiated.data!.scanId, 2);
    expect(completed.success).toBe(true);
    expect(completed.data?.status).toBe('processing');

    const scans = await getMyScans();
    expect(scans.success).toBe(true);
    expect(scans.data?.scans.some((scan) => scan.id === initiated.data!.scanId)).toBe(true);
  });

  test('admin and tailor auth boundary', async () => {
    const adminEmail = randomEmail('integration.admin');
    const adminPassword = 'AdminPass123!';
    const tailorEmail = randomEmail('integration.boundary.tailor');
    const tailorPassword = 'TailorBoundary123!';

    const adminRegistration = await authService.register('Integration Admin', adminEmail, adminPassword, 'customer');
    expect(adminRegistration.success).toBe(true);

    await updateUserByEmail(adminEmail, {
      isEmailVerified: true,
      accountStatus: 'active',
      role: 'admin',
    });

    const adminLogin = await authService.login(adminEmail, adminPassword, false);
    expect(adminLogin.success).toBe(true);

    await setAuthToken(adminLogin.data!.user_access_token);
    const adminReadUsers = await usersService.getAllUsers({ page: 1, limit: 5 });

    expect(adminReadUsers.success).toBe(true);
    expect(Array.isArray(adminReadUsers.data?.users)).toBe(true);

    const tailorRegistration = await authService.register('Boundary Tailor', tailorEmail, tailorPassword, 'tailor');
    expect(tailorRegistration.success).toBe(true);

    await updateUserByEmail(tailorEmail, {
      isEmailVerified: true,
      accountStatus: 'active',
      role: 'tailor',
    });

    const tailorLogin = await authService.login(tailorEmail, tailorPassword, false);
    expect(tailorLogin.success).toBe(true);

    await setAuthToken(tailorLogin.data!.user_access_token);
    const tailorReadUsers = await usersService.getAllUsers({ page: 1, limit: 5 });

    expect(tailorReadUsers.success).toBe(false);
    expect(tailorReadUsers.error?.statusCode).toBe(403);
  });
});
