// Servizi di base

export class UserService {
  async findUserById(id: string) {
    return { id, email: 'test@example.com' };
  }
}

export class PropertyService {
  async findPropertyById(id: string) {
    return { id, name: 'Test Property' };
  }
}