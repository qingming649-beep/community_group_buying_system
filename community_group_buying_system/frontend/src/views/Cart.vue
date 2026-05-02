<template>
  <div class="cart-page">
    <h2>🛒 购物车</h2>
    
    <el-empty v-if="items.length === 0" description="购物车空空如也">
      <el-button type="primary" @click="goToShop">去购物</el-button>
    </el-empty>
    
    <template v-else>
      <el-table :data="items" style="width: 100%" stripe>
        <el-table-column prop="name" label="商品名称" width="200" />
        <el-table-column prop="price" label="单价" width="120">
          <template #default="scope">
            ¥{{ scope.row.price }}
          </template>
        </el-table-column>
        <el-table-column label="数量" width="200">
          <template #default="scope">
            <el-input-number
              v-model="scope.row.quantity"
              :min="1"
              :max="scope.row.stock"
              size="small"
              @change="updateQuantity(scope.row.productId, scope.row.quantity)"
            />
            <span class="stock-tip">库存: {{ scope.row.stock }}</span>
          </template>
        </el-table-column>
        <el-table-column label="小计" width="120">
          <template #default="scope">
            <span class="subtotal">¥{{ (scope.row.price * scope.row.quantity).toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="scope">
            <el-button type="danger" size="small" link @click="removeItem(scope.row.productId)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
      
      <div class="cart-footer">
        <div class="summary">
          <span class="total-text">商品总数: <strong>{{ totalItems }}</strong> 件</span>
          <span class="total-price">合计: <strong>¥{{ totalPrice.toFixed(2) }}</strong></span>
        </div>
        <div class="actions">
          <el-button @click="clearCart">清空购物车</el-button>
          <el-button type="primary" size="large" @click="showOrderDialog">
            提交订单
          </el-button>
        </div>
      </div>
    </template>
    
    <el-dialog v-model="orderDialogVisible" title="填写订单信息" width="500px">
      <el-form :model="orderForm" :rules="orderRules" ref="orderFormRef" label-width="100px">
        <el-form-item label="收货人" prop="customerName">
          <el-input v-model="orderForm.customerName" placeholder="请输入收货人姓名" />
        </el-form-item>
        <el-form-item label="联系电话" prop="customerPhone">
          <el-input v-model="orderForm.customerPhone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="收货地址" prop="customerAddress">
          <el-input
            v-model="orderForm.customerAddress"
            type="textarea"
            :rows="3"
            placeholder="请输入收货地址"
          />
        </el-form-item>
        <el-form-item label="订单金额">
          <el-input :value="`¥${totalPrice.toFixed(2)}`" disabled />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="orderDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="submitOrder">提交订单</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { orderApi } from '../api';
import { useCartStore } from '../stores/cart';

const router = useRouter();
const cartStore = useCartStore();

const items = computed(() => cartStore.items);
const totalItems = computed(() => cartStore.totalItems);
const totalPrice = computed(() => cartStore.totalPrice);

const orderDialogVisible = ref(false);
const submitting = ref(false);
const orderFormRef = ref(null);

const orderForm = reactive({
  customerName: '',
  customerPhone: '',
  customerAddress: ''
});

const orderRules = {
  customerName: [{ required: true, message: '请输入收货人姓名', trigger: 'blur' }],
  customerPhone: [
    { required: true, message: '请输入联系电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  customerAddress: [{ required: true, message: '请输入收货地址', trigger: 'blur' }]
};

const goToShop = () => router.push('/');

const updateQuantity = (productId, quantity) => {
  cartStore.updateQuantity(productId, quantity);
};

const removeItem = (productId) => {
  ElMessageBox.confirm('确定要删除该商品吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    cartStore.removeItem(productId);
    ElMessage.success('已删除');
  }).catch(() => {});
};

const clearCart = () => {
  ElMessageBox.confirm('确定要清空购物车吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    cartStore.clearCart();
    ElMessage.success('购物车已清空');
  }).catch(() => {});
};

const showOrderDialog = () => {
  orderDialogVisible.value = true;
};

const submitOrder = async () => {
  if (!orderFormRef.value) return;
  
  await orderFormRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true;
      try {
        const orderData = {
          ...orderForm,
          items: items.value.map(item => ({
            productId: item.productId,
            quantity: item.quantity
          }))
        };
        
        const response = await orderApi.create(orderData);
        
        ElMessage.success('订单提交成功！');
        cartStore.clearCart();
        orderDialogVisible.value = false;
        
        orderForm.customerName = '';
        orderForm.customerPhone = '';
        orderForm.customerAddress = '';
        
        router.push('/orders');
      } catch (error) {
        ElMessage.error('订单提交失败: ' + (error.response?.data?.error || error.message));
      } finally {
        submitting.value = false;
      }
    }
  });
};
</script>

<style scoped>
.cart-page {
  max-width: 1200px;
  margin: 0 auto;
}

.cart-page h2 {
  margin-bottom: 20px;
  color: #303133;
}

.stock-tip {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}

.subtotal {
  font-weight: bold;
  color: #e6a23c;
}

.cart-footer {
  margin-top: 20px;
  padding: 20px;
  background-color: #fff;
  border-radius: 4px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.summary {
  display: flex;
  gap: 30px;
  font-size: 16px;
}

.total-text {
  color: #606266;
}

.total-price {
  font-size: 18px;
}

.total-price strong {
  color: #e6a23c;
  font-size: 24px;
}

.actions {
  display: flex;
  gap: 15px;
  align-items: center;
}
</style>
