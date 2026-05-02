<template>
  <div class="admin-page">
    <h2>⚙️ 管理后台</h2>
    
    <el-tabs v-model="activeTab">
      <el-tab-pane label="商品管理" name="products">
        <div class="tab-actions">
          <el-button type="primary" @click="showProductDialog">
            <el-icon><Plus /></el-icon> 添加商品
          </el-button>
          <el-button @click="loadProducts">
            <el-icon><Refresh /></el-icon> 刷新
          </el-button>
        </div>
        
        <el-table :data="products" style="width: 100%" stripe>
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="name" label="商品名称" width="200" />
          <el-table-column prop="price" label="价格" width="120">
            <template #default="scope">
              ¥{{ scope.row.price }}
            </template>
          </el-table-column>
          <el-table-column prop="stock" label="库存" width="120">
            <template #default="scope">
              <el-tag :type="scope.row.stock === 0 ? 'danger' : scope.row.stock < 10 ? 'warning' : 'success'" size="small">
                {{ scope.row.stock }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="category" label="分类" width="120" />
          <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
          <el-table-column label="创建时间" width="180">
            <template #default="scope">
              {{ formatDate(scope.row.createdAt) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="scope">
              <el-button type="primary" size="small" link @click="editProduct(scope.row)">
                编辑
              </el-button>
              <el-button type="warning" size="small" link @click="showStockDialog(scope.row)">
                调整库存
              </el-button>
              <el-button type="danger" size="small" link @click="deleteProduct(scope.row)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
      
      <el-tab-pane label="订单管理" name="orders">
        <div class="tab-actions">
          <el-button @click="loadOrders">
            <el-icon><Refresh /></el-icon> 刷新
          </el-button>
        </div>
        
        <el-table :data="orders" style="width: 100%" stripe>
          <el-table-column prop="id" label="ID" width="80" />
          <el-table-column prop="orderNumber" label="订单号" width="250" />
          <el-table-column prop="customerName" label="收货人" width="100" />
          <el-table-column prop="customerPhone" label="电话" width="130" />
          <el-table-column prop="totalAmount" label="金额" width="120">
            <template #default="scope">
              <span class="amount">¥{{ scope.row.totalAmount }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="100">
            <template #default="scope">
              <el-tag :type="getStatusType(scope.row.status)" size="small">
                {{ getStatusText(scope.row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="180">
            <template #default="scope">
              {{ formatDate(scope.row.createdAt) }}
            </template>
          </el-table-column>
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="scope">
              <el-button type="primary" size="small" link @click="viewOrder(scope.row)">
                查看
              </el-button>
              <el-button
                type="warning"
                size="small"
                link
                :disabled="scope.row.status === 'cancelled' || scope.row.status === 'delivered'"
                @click="showStatusDialog(scope.row)"
              >
                修改状态
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>
    
    <el-dialog v-model="productDialogVisible" :title="isEdit ? '编辑商品' : '添加商品'" width="600px">
      <el-form :model="productForm" :rules="productRules" ref="productFormRef" label-width="100px">
        <el-form-item label="商品名称" prop="name">
          <el-input v-model="productForm.name" placeholder="请输入商品名称" />
        </el-form-item>
        <el-form-item label="价格" prop="price">
          <el-input-number v-model="productForm.price" :min="0" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="库存" prop="stock">
          <el-input-number v-model="productForm.stock" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-select v-model="productForm.category" placeholder="请选择分类" style="width: 100%">
            <el-option label="水果" value="水果" />
            <el-option label="蔬菜" value="蔬菜" />
            <el-option label="禽蛋" value="禽蛋" />
            <el-option label="乳制品" value="乳制品" />
            <el-option label="粮油" value="粮油" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>
        <el-form-item label="描述" prop="description">
          <el-input v-model="productForm.description" type="textarea" :rows="3" placeholder="请输入商品描述" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="productDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="productSubmitting" @click="saveProduct">保存</el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="stockDialogVisible" title="调整库存" width="400px">
      <div class="stock-info">
        <p>商品: <strong>{{ currentProduct?.name }}</strong></p>
        <p>当前库存: <strong>{{ currentProduct?.stock }}</strong></p>
      </div>
      <el-form :model="stockForm" label-width="100px" style="margin-top: 20px">
        <el-form-item label="调整方式">
          <el-radio-group v-model="stockForm.type">
            <el-radio value="add">增加</el-radio>
            <el-radio value="reduce">减少</el-radio>
            <el-radio value="set">设置为</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="数量">
          <el-input-number v-model="stockForm.quantity" :min="0" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="stockDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="stockSubmitting" @click="updateStock">确认</el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="statusDialogVisible" title="修改订单状态" width="400px">
      <div class="order-info">
        <p>订单号: <strong>{{ currentOrder?.orderNumber }}</strong></p>
        <p>当前状态: <el-tag :type="getStatusType(currentOrder?.status)" size="small">{{ getStatusText(currentOrder?.status) }}</el-tag></p>
      </div>
      <el-form label-width="100px" style="margin-top: 20px">
        <el-form-item label="新状态">
          <el-select v-model="newStatus" placeholder="请选择新状态" style="width: 100%">
            <el-option label="待付款" value="pending" />
            <el-option label="已付款" value="paid" />
            <el-option label="已发货" value="shipped" />
            <el-option label="已送达" value="delivered" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="statusDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="statusSubmitting" @click="updateOrderStatus">确认</el-button>
      </template>
    </el-dialog>
    
    <el-dialog v-model="orderDetailVisible" title="订单详情" width="700px">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="订单号">{{ selectedOrder?.orderNumber }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          <el-tag :type="getStatusType(selectedOrder?.status)">{{ getStatusText(selectedOrder?.status) }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="收货人">{{ selectedOrder?.customerName }}</el-descriptions-item>
        <el-descriptions-item label="联系电话">{{ selectedOrder?.customerPhone }}</el-descriptions-item>
        <el-descriptions-item label="收货地址" :span="2">{{ selectedOrder?.customerAddress }}</el-descriptions-item>
        <el-descriptions-item label="订单金额">
          <span style="color: #e6a23c; font-weight: bold; font-size: 18px">¥{{ selectedOrder?.totalAmount }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="下单时间">{{ formatDate(selectedOrder?.createdAt) }}</el-descriptions-item>
      </el-descriptions>
      
      <h4 style="margin: 20px 0 10px 0">商品明细</h4>
      <el-table :data="selectedOrder?.OrderItems || []" style="width: 100%" size="small">
        <el-table-column prop="Product.name" label="商品名称">
          <template #default="scope">
            {{ scope.row.Product?.name || '未知商品' }}
          </template>
        </el-table-column>
        <el-table-column prop="price" label="单价">
          <template #default="scope">
            ¥{{ scope.row.price }}
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" />
        <el-table-column label="小计">
          <template #default="scope">
            ¥{{ (scope.row.price * scope.row.quantity).toFixed(2) }}
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Plus, Refresh } from '@element-plus/icons-vue';
import { productApi, orderApi } from '../api';

const activeTab = ref('products');
const products = ref([]);
const orders = ref([]);

const productDialogVisible = ref(false);
const isEdit = ref(false);
const productSubmitting = ref(false);
const productFormRef = ref(null);

const stockDialogVisible = ref(false);
const currentProduct = ref(null);
const stockSubmitting = ref(false);

const statusDialogVisible = ref(false);
const currentOrder = ref(null);
const newStatus = ref('');
const statusSubmitting = ref(false);

const orderDetailVisible = ref(false);
const selectedOrder = ref(null);

const productForm = reactive({
  name: '',
  price: 0,
  stock: 0,
  category: '',
  description: ''
});

const stockForm = reactive({
  type: 'add',
  quantity: 0
});

const productRules = {
  name: [{ required: true, message: '请输入商品名称', trigger: 'blur' }],
  price: [{ required: true, message: '请输入价格', trigger: 'blur' }],
  stock: [{ required: true, message: '请输入库存', trigger: 'blur' }]
};

const loadProducts = async () => {
  try {
    const response = await productApi.getAll();
    products.value = response.data;
  } catch (error) {
    ElMessage.error('加载商品失败: ' + (error.response?.data?.error || error.message));
  }
};

const loadOrders = async () => {
  try {
    const response = await orderApi.getAll();
    orders.value = response.data;
  } catch (error) {
    ElMessage.error('加载订单失败: ' + (error.response?.data?.error || error.message));
  }
};

const showProductDialog = () => {
  isEdit.value = false;
  Object.assign(productForm, {
    name: '',
    price: 0,
    stock: 0,
    category: '',
    description: ''
  });
  productDialogVisible.value = true;
};

const editProduct = (product) => {
  isEdit.value = true;
  Object.assign(productForm, {
    id: product.id,
    name: product.name,
    price: product.price,
    stock: product.stock,
    category: product.category || '',
    description: product.description || ''
  });
  productDialogVisible.value = true;
};

const saveProduct = async () => {
  if (!productFormRef.value) return;
  
  await productFormRef.value.validate(async (valid) => {
    if (valid) {
      productSubmitting.value = true;
      try {
        if (isEdit.value) {
          await productApi.update(productForm.id, productForm);
          ElMessage.success('商品更新成功');
        } else {
          await productApi.create(productForm);
          ElMessage.success('商品添加成功');
        }
        productDialogVisible.value = false;
        loadProducts();
      } catch (error) {
        ElMessage.error('操作失败: ' + (error.response?.data?.error || error.message));
      } finally {
        productSubmitting.value = false;
      }
    }
  });
};

const deleteProduct = (product) => {
  ElMessageBox.confirm(`确定要删除商品"${product.name}"吗？`, '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      await productApi.delete(product.id);
      ElMessage.success('商品已删除');
      loadProducts();
    } catch (error) {
      ElMessage.error('删除失败: ' + (error.response?.data?.error || error.message));
    }
  }).catch(() => {});
};

const showStockDialog = (product) => {
  currentProduct.value = product;
  stockForm.type = 'add';
  stockForm.quantity = 0;
  stockDialogVisible.value = true;
};

const updateStock = async () => {
  let newStock = currentProduct.value.stock;
  
  switch (stockForm.type) {
    case 'add':
      newStock += stockForm.quantity;
      break;
    case 'reduce':
      newStock -= stockForm.quantity;
      if (newStock < 0) {
        ElMessage.error('库存不能为负数');
        return;
      }
      break;
    case 'set':
      newStock = stockForm.quantity;
      break;
  }
  
  stockSubmitting.value = true;
  try {
    await productApi.update(currentProduct.value.id, { stock: newStock });
    ElMessage.success('库存调整成功');
    stockDialogVisible.value = false;
    loadProducts();
  } catch (error) {
    ElMessage.error('调整失败: ' + (error.response?.data?.error || error.message));
  } finally {
    stockSubmitting.value = false;
  }
};

const showStatusDialog = (order) => {
  currentOrder.value = order;
  newStatus.value = order.status;
  statusDialogVisible.value = true;
};

const updateOrderStatus = async () => {
  if (newStatus.value === currentOrder.value.status) {
    ElMessage.warning('状态未改变');
    return;
  }
  
  if (newStatus.value === 'cancelled') {
    await ElMessageBox.confirm(
      '取消订单将恢复商品库存，确定要取消吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
  }
  
  statusSubmitting.value = true;
  try {
    await orderApi.updateStatus(currentOrder.value.id, newStatus.value);
    ElMessage.success('订单状态更新成功');
    statusDialogVisible.value = false;
    loadOrders();
  } catch (error) {
    ElMessage.error('更新失败: ' + (error.response?.data?.error || error.message));
  } finally {
    statusSubmitting.value = false;
  }
};

const viewOrder = (order) => {
  selectedOrder.value = order;
  orderDetailVisible.value = true;
};

const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

const getStatusText = (status) => {
  const statusMap = {
    pending: '待付款',
    paid: '已付款',
    shipped: '已发货',
    delivered: '已送达',
    cancelled: '已取消'
  };
  return statusMap[status] || status;
};

const getStatusType = (status) => {
  const typeMap = {
    pending: 'warning',
    paid: 'primary',
    shipped: 'info',
    delivered: 'success',
    cancelled: 'danger'
  };
  return typeMap[status] || 'info';
};

onMounted(() => {
  loadProducts();
  loadOrders();
});
</script>

<style scoped>
.admin-page {
  max-width: 1400px;
  margin: 0 auto;
}

.admin-page h2 {
  margin-bottom: 20px;
  color: #303133;
}

.tab-actions {
  margin-bottom: 15px;
  display: flex;
  gap: 10px;
}

.amount {
  font-weight: bold;
  color: #e6a23c;
}

.stock-info, .order-info {
  line-height: 2;
}

.stock-info strong, .order-info strong {
  color: #409eff;
}
</style>
