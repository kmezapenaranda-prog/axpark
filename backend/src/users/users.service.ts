import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserStatus } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { hashPassword } from '../common/password';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.userRepo.findOne({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException(`Ya existe un usuario con el email ${dto.email}`);
    }
    const passwordHash = await hashPassword(dto.password);
    const user = this.userRepo.create({
      tenantId: dto.tenantId ?? null,
      email: dto.email,
      passwordHash,
      fullName: dto.fullName,
      role: dto.role,
      status: dto.status,
    });
    return this.userRepo.save(user);
  }

  findAll(): Promise<User[]> {
    return this.userRepo.find({ order: { createdAt: 'DESC' } });
  }

  async findOne(id: number): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException(`Usuario ${id} no encontrado`);
    return user;
  }

  findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { email } });
  }

  findByEmailWithTenant(email: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { email }, relations: { tenant: true } });
  }

  /** Usuario y su negocio, para comprobar en cada petición que la sesión sigue siendo válida. */
  findForSession(id: number): Promise<User | null> {
    return this.userRepo.findOne({ where: { id }, relations: { tenant: true } });
  }

  findByTenant(tenantId: number): Promise<User[]> {
    return this.userRepo.find({ where: { tenantId }, order: { createdAt: 'DESC' } });
  }

  async update(id: number, dto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);
    const authorityChanged =
      (dto.role !== undefined && dto.role !== user.role) ||
      (dto.status !== undefined && dto.status !== user.status);
    Object.assign(user, {
      ...(dto.fullName !== undefined && { fullName: dto.fullName }),
      ...(dto.role !== undefined && { role: dto.role }),
      ...(dto.status !== undefined && { status: dto.status }),
    });
    // Cambiar rol o estado cierra sus sesiones abiertas: tendrá que volver a entrar.
    if (authorityChanged) user.sessionVersion = (user.sessionVersion ?? 0) + 1;
    return this.userRepo.save(user);
  }

  /** Pone una contraseña nueva y cierra todas las sesiones abiertas de ese usuario. */
  async setPassword(id: number, password: string): Promise<void> {
    await this.findOne(id);
    const passwordHash = await hashPassword(password);
    await this.userRepo.update(id, { passwordHash });
    await this.userRepo.increment({ id }, 'sessionVersion', 1);
  }

  async deactivate(id: number): Promise<void> {
    await this.findOne(id);
    await this.userRepo.update(id, { status: UserStatus.INACTIVE });
    await this.userRepo.increment({ id }, 'sessionVersion', 1);
  }
}
