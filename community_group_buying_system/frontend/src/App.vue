<template>
  <el-container>
    <el-header>
      <div class="header-content">
        <h2>🏪 社区团购系统</h2>
        <div class="nav-buttons">
          <el-button type="primary" @click="goToShop">
            <el-icon><Shop /></el-icon> 购物
          </el-button>
          <el-button type="success" @click="goToCart">
            <el-icon><ShoppingCart /></el-icon> 购物车
            <el-badge :value="cartCount" :max="99" class="badge">
            </el-badge>
          </el-button>
          <el-button type="warning" @click="goToOrders">
            <el-icon><Document /></el-icon> 我的订单
          </el-button>
          <el-button type="info" @click="goToAdmin">
            <el-icon><Setting /></el-icon> 管理后台
          </el-button>
        </div>
      </div>
    </el-header>
    <el-main>
      <router-view />
    </el-main>
  </el-container>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useCartStore } from './stores/cart';
import { Shop, ShoppingCart, Document, Setting } from '@element-plus/icons-vue';

const router = useRouter();
const cartStore = useCartStore();

const cartCount = computed(() => cartStore.totalItems);

const goToShop = () => router.push('/');
const goToCart = () => router.push('/cart');
const goToOrders = () => router.push('/orders');
const goToAdmin = () => router.push('/admin');
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB',
    'Microsoft YaHei', Arial, sans-serif;
}

.el-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 100%;
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px;
}

.nav-buttons {
  display: flex;
  gap: 10px;
  align-items: center;
}

.badge {
  margin-left: 8px;
}

.el-main {
  background-color: #f5f7fa;
  padding: 20px;
  min-height: calc(100vh - 60px);
}
</style>
