// Types for config objects
export interface AppConfig {
  port: number;
}

export interface JwtConfig {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: string;
  refreshExpiresIn: string;
}

export interface DbConfig {
  host: string;
  port: number;
  userName: string;
  password: string;
  database: string;
}

export interface ArgonConfig {
  memoryCost: number;
  timeCost: number;
  parallelism: number;
}
