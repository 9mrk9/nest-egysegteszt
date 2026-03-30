import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../prisma.service';
import { Context, createMockContext, MockContext } from '../context';

describe('UsersService', () => {
  let service: UsersService;
  let mockCtx: MockContext;
  let ctx: Context;

  const user = {
    id: 1,
    email: 'johndoe@example.com',
    banned: false,
  };

  const bannedUser = {
    id: 2,
    email: 'banned@example.com',
    banned: true,
  };

  beforeEach(async () => {
    mockCtx = createMockContext();
    ctx = mockCtx as unknown as Context;
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: ctx.prisma,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('ban sets banned to true for an existing user', async () => {
    const updatedUser = { ...user, banned: true };

    mockCtx.prisma.user.findUnique.mockResolvedValue(user);
    mockCtx.prisma.user.update.mockResolvedValue(updatedUser);

    const result = await service.ban(user.id);

    expect(result).toEqual(updatedUser);
    expect(mockCtx.prisma.user.update.mock.calls[0]?.[0]).toEqual({
      where: { id: user.id },
      data: { banned: true },
    });
  });

  it('ban throws when the user does not exist', async () => {
    mockCtx.prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.ban(999)).rejects.toThrow(NotFoundException);
  });

  it('findAll returns all non-banned users', async () => {
    const users = [user, { id: 3, email: 'jane@example.com', banned: true }];

    mockCtx.prisma.user.findMany.mockResolvedValue(users.filter((u) => !u.banned));

    const result = await service.findAll();

    expect(result).toEqual(users.filter((u) => !u.banned));
    expect(mockCtx.prisma.user.findMany.mock.calls[0]?.[0]).toEqual({
      where: { banned: false },
    });
  });

  it('findOne returns the requested user when not banned', async () => {
    mockCtx.prisma.user.findUnique.mockResolvedValue(user);

    const result = await service.findOne(user.id);

    expect(result).toEqual(user);
    expect(mockCtx.prisma.user.findUnique.mock.calls[0]?.[0]).toEqual({
      where: { id: user.id },
    });
  });

  it('findOne throws when the user is banned', async () => {
    mockCtx.prisma.user.findUnique.mockResolvedValue(bannedUser);

    await expect(service.findOne(bannedUser.id)).rejects.toThrow(ForbiddenException);
  });

  it('findOne throws when the user does not exist', async () => {
    mockCtx.prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('remove deletes the user even if the user is banned', async () => {
    mockCtx.prisma.user.findUnique.mockResolvedValue(bannedUser);
    mockCtx.prisma.user.delete.mockResolvedValue(bannedUser);

    const result = await service.remove(bannedUser.id);

    expect(result).toEqual(bannedUser);
    expect(mockCtx.prisma.user.delete.mock.calls[0]?.[0]).toEqual({
      where: { id: bannedUser.id },
    });
  });

  it('remove throws when the user does not exist', async () => {
    mockCtx.prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.remove(999)).rejects.toThrow(NotFoundException);
  });
});
