import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly db: PrismaService) {}

  async findOne(id: number) {
    const user = await this.db.user.findUnique({
      where: {
        id,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.banned) {
      throw new ForbiddenException('User is banned');
    }

    return user;
  }

  async ban(id: number) {
    const user = await this.db.user.findUnique({
      where: {
        id,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return await this.db.user.update({
      where: {
        id,
      },
      data: {
        banned: true,
      },
    });
  }

  findAll() {
    return this.db.user.findMany({
      where: {
        banned: false,
      },
    });
  }

  async remove(id: number) {
    const user = await this.db.user.findUnique({
      where: {
        id,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.db.user.delete({
      where: {
        id: user.id,
      },
    });
  }
}
